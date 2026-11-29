import { error, fail } from '@sveltejs/kit';
import { listGames } from '$lib/server/games-api';
import { duelSetup, prefersGame, setGamePreference } from '$lib/server/games/access';
import { rankingRows, submittedGameDates } from '$lib/server/games/result-visibility';
import { submitResult } from '$lib/server/games/submit-result';
import { currentGameDate, firstGameDate } from '$lib/server/games/results';
import { compareGamePair, displayGameResult, gameResultScore, rankGameResults } from '$lib/utils/game-result-summary';
import { games, isPreferredGame, puzzleDay, recordDate, type Game, type GameRecord, type PreferredGame } from '$lib/utils/games';
import { rngdleRankingRolls, rngdleRollDate, rngdleRolls, rngdleUsernameFor, saveRngdleUsername, syncRngdleResult } from '$lib/server/games/rngdle';
import { compareRngdleDays } from '$lib/server/games/rngdle-duel';
import { formatPoints } from '$lib/utils/shared/ranking';
import { rngdleRanking } from '$lib/server/games/rngdle-ranking';
import { calendarWeekRange } from '$lib/utils/shared/calendar';
import type { Actions, PageServerLoad } from './$types';

const gameIds = Object.keys(games) as Game[];
const previewLimit = 3;

function readPeriod(value: string | null): 'daily' | 'weekly' | 'monthly' | 'global' {
    return value === 'weekly' || value === 'monthly' || value === 'global' ? value : 'daily';
}

export const load: PageServerLoad = async ({ locals, setHeaders, url }) => {
    setHeaders({ 'Cache-Control': 'private, no-store' });
    const viewerId = locals.user?.id;
    const now = new Date();
    const date = currentGameDate(undefined, now);
    const rngdleDate = now.toISOString().slice(0, 10);
    const puzzleDates = gameIds.map(game => currentGameDate(game, now));
    const duelPeriod = readPeriod(url.searchParams.get('duel'));
    const resultsPeriod = readPeriod(url.searchParams.get('results'));
    const reader = viewerId ?? 'public-games';
    const { start, end } = calendarWeekRange(date);

    function inPeriod(day: string, period: ReturnType<typeof readPeriod>, puzzleDate: string) {
        if (period === 'daily') return day === puzzleDate;
        if (period === 'weekly') return day >= start && day < end;
        if (period === 'monthly') return day.slice(0, 7) === date.slice(0, 7);
        return true;
    }

    const rngdleEnabled = viewerId ? prefersGame(viewerId, 'rngdle') : Promise.resolve(false);
    const rngdleHistory = rngdleEnabled.then(enabled => enabled || !viewerId
        ? rngdleRankingRolls(reader, resultsPeriod === 'daily' && duelPeriod === 'daily' ? rngdleDate : undefined).catch(() => null)
        : undefined);
    const [pairing, matches] = await Promise.all([
        duelSetup(viewerId),
        Promise.allSettled(gameIds.map((game, index) => listGames<GameRecord>(games[game].endpoint, reader,
            duelPeriod !== 'daily' || resultsPeriod !== 'daily' ? undefined
                : game === 'isaaconnect' ? { day: String(puzzleDay(game, puzzleDates[index])) } : { date: puzzleDates[index] })))
    ]);
    const { roster, players, commonGames } = pairing;
    const profiles = new Map(roster.map(player => [player.id, player]));
    const preferredGames = profiles.get(viewerId ?? '')?.preferredGames ?? [];
    const shownGames = gameIds.flatMap((game, index) => {
        if (viewerId && !preferredGames.includes(game)) return [];
        const match = matches[index];
        const puzzleDate = puzzleDates[index];
        const records = match.status === 'fulfilled' ? match.value.filter(record => {
            const day = recordDate(record);
            return day >= firstGameDate && day <= puzzleDate;
        }) : [];
        return [{ game, puzzleDate, available: match.status === 'fulfilled', records, visibleDates: submittedGameDates(records, viewerId) }];
    });

    const results = shownGames.map(({ game, puzzleDate, available, records, visibleDates }) => ({
        game,
        date: resultsPeriod === 'daily' ? puzzleDate : undefined,
        available,
        rows: rankingRows(records.filter(record => profiles.has(record.user_id) && inPeriod(recordDate(record), resultsPeriod, puzzleDate)),
            profiles, visibleDates, resultsPeriod !== 'daily').slice(0, previewLimit)
    }));
    const rngdleRecords = await rngdleHistory;
    const rngdleResults = rngdleRecords === undefined ? [] : [{
        game: 'rngdle' as const,
        date: resultsPeriod === 'daily' ? rngdleDate : undefined,
        available: rngdleRecords !== null,
        rows: rngdleRanking((rngdleRecords ?? []).filter(roll => inPeriod(rngdleRollDate(roll), resultsPeriod, rngdleDate)),
            profiles, viewerId, resultsPeriod === 'daily' ? rngdleDate : '0001-01-01', rngdleDate, resultsPeriod === 'daily', false).rows.slice(0, previewLimit)
    }];
    const submissions = viewerId ? shownGames.map(({ game, puzzleDate, available, records }) => {
        const saved = rankGameResults(game, records.filter(record => record.user_id === viewerId && recordDate(record) === puzzleDate))[0];
        return { game, date: puzzleDate, available, result: displayGameResult(saved) };
    }) : null;
    const hasRngdle = await rngdleEnabled;
    const username = viewerId && hasRngdle ? await rngdleUsernameFor(viewerId) : null;
    const latest = viewerId && username ? await rngdleRolls(viewerId, username, viewerId, 0, 1).catch(() => null) : [];
    const latestRoll = latest?.[0];
    // RNGdle resets at midnight UTC.
    const utcDayStart = Date.parse(now.toISOString().slice(0, 10));
    const rolledAt = latestRoll ? Date.parse(latestRoll.rolled_at) : NaN;
    const currentRoll = rolledAt >= utcDayStart && rolledAt < utcDayStart + 86_400_000 ? latestRoll : null;
    const rngdle = hasRngdle ? { username, roll: currentRoll, available: latest !== null } : null;
    const availableGames = viewerId ? [
        ...gameIds.filter(game => !preferredGames.includes(game)),
        ...(!hasRngdle ? ['rngdle' as const] : [])
    ] : [];
    const previews = { results: [...results, ...rngdleResults], date, submissions, availableGames, duelPeriod, resultsPeriod, rngdle };
    if (!players) return { ...previews, duel: null };

    const totalsByDay = new Map<string, [number, number]>();
    const playerIds = [players[0].id, players[1].id] as const;
    function countWin(day: string, outcome: ReturnType<typeof compareGamePair>['outcome'], wins: number[]) {
        if (outcome !== 'first' && outcome !== 'second') return;
        const index = outcome === 'first' ? 0 : 1;
        const totals = totalsByDay.get(day) ?? [0, 0];
        wins[index]++;
        totals[index]++;
        totalsByDay.set(day, totals);
    }

    const matchups: {
        game: PreferredGame;
        date: string;
        available: boolean;
        hidden: boolean;
        outcome: ReturnType<typeof compareGamePair>['outcome'];
        scores: (string | number | null)[];
    }[] = shownGames.filter(match => commonGames.includes(match.game)).map(({ game, puzzleDate, available, records, visibleDates }) => {
        const byDay = new Map<string, GameRecord[]>();
        for (const record of records) {
            const day = recordDate(record);
            if (!inPeriod(day, duelPeriod, puzzleDate) || !playerIds.includes(record.user_id)) continue;
            const entries = byDay.get(day) ?? [];
            entries.push(record);
            byDay.set(day, entries);
        }

        if (duelPeriod === 'daily') {
            const hidden = available && !visibleDates.has(puzzleDate);
            const outcome = available && !hidden ? compareGamePair(game, byDay.get(puzzleDate) ?? [], playerIds) : null;
            const hiddenScore = game === 'isaaconnect' ? '?/4' : '?/6';
            return {
                game, date: puzzleDate, available, hidden, outcome: outcome?.outcome ?? null,
                scores: hidden ? [hiddenScore, hiddenScore] : outcome?.results.map(record => record ? gameResultScore(record) : null) ?? [null, null]
            };
        }

        if (!available) return { game, date: puzzleDate, available, hidden: false, outcome: null, scores: [null, null] };

        const wins = [0, 0];
        for (const [day, entries] of byDay) {
            const { outcome } = compareGamePair(game, entries, playerIds);
            countWin(day, outcome, wins);
        }
        return {
            game, date: puzzleDate, available, hidden: false, scores: wins,
            outcome: wins[0] === wins[1] ? null : wins[0] > wins[1] ? 'first' as const : 'second' as const
        };
    });
    if (commonGames.includes('rngdle') && rngdleRecords !== undefined) {
        const available = rngdleRecords !== null;
        const rolls = compareRngdleDays(rngdleRecords ?? [], playerIds, viewerId);
        const hidden = available && duelPeriod === 'daily' && !rolls.visibleDates.has(rngdleDate);
        const today = rolls.matchups.get(rngdleDate);
        const wins = [0, 0];
        if (duelPeriod !== 'daily') {
            for (const [day, matchup] of rolls.matchups) {
                if (day >= firstGameDate && day <= rngdleDate && inPeriod(day, duelPeriod, rngdleDate)) countWin(day, matchup.outcome, wins);
            }
        }
        matchups.push({
            game: 'rngdle', date: rngdleDate, available, hidden,
            outcome: !available || hidden ? null : duelPeriod === 'daily' ? today?.outcome ?? null
                : wins[0] === wins[1] ? null : wins[0] > wins[1] ? 'first' : 'second',
            scores: !available ? [null, null] : hidden ? ['?', '?'] : duelPeriod === 'daily'
                ? today?.totals.map((total, index) => today.rolls[index].length ? formatPoints(total) : null) ?? [null, null]
                : wins
        });
    }
    if (!matchups.length) return { ...previews, duel: null };

    const points = duelPeriod === 'daily'
        ? [matchups.filter(match => match.outcome === 'first').length, matchups.filter(match => match.outcome === 'second').length]
        : [
            [...totalsByDay.values()].filter(([left, right]) => left > right).length,
            [...totalsByDay.values()].filter(([left, right]) => right > left).length
        ];
    const showPoints = matchups.every(matchup => matchup.available && !matchup.hidden);
    return { ...previews, duel: { players, matchups, points: showPoints ? points : null } };
};

export const actions = {
    submitResult,
    async saveRngdle({ locals, request }) {
        if (!locals.user) error(403, 'Sign in to link your RNGdle account.');
        if (!await prefersGame(locals.user.id, 'rngdle')) error(403, 'Add RNGdle to your preferred games first.');
        return saveRngdleUsername(request, locals.user.id);
    },
    async syncRngdle({ locals }) {
        if (!locals.user) error(403, 'Sign in to sync your RNGdle result.');
        const userId = locals.user.id;
        if (!await prefersGame(userId, 'rngdle')) error(403, 'Add RNGdle to your preferred games first.');
        const username = await rngdleUsernameFor(userId);
        if (!username) return fail(400, { rngdleSyncMessage: 'Link your RNGdle username first.' });
        try {
            const roll = await syncRngdleResult(userId, username);
            if (!roll) return fail(404, { rngdleSyncMessage: 'No roll for today yet. Roll on RNGdle, then sync again.' });
            return { rngdleSyncMessage: 'Today’s roll is synced.', rngdleSynced: true };
        } catch {
            return fail(503, { rngdleSyncMessage: 'Unable to sync RNGdle right now. Try again shortly.' });
        }
    },
    async gamePreference({ locals, request }) {
        if (!locals.user) error(403, 'Sign in to set your preferred games.');
        const form = await request.formData();
        const game = form.get('game');
        const mode = form.get('mode');
        if (typeof game !== 'string' || !isPreferredGame(game) || (mode !== 'add' && mode !== 'remove')) {
            error(400, 'Choose a valid game preference.');
        }
        await setGamePreference(locals.user.id, game, mode === 'add');
        return { game, preferenceSaved: true as const };
    }
} satisfies Actions;
