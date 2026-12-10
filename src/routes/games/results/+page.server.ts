import { error, redirect } from '@sveltejs/kit';
import { listGames } from '$lib/server/games-api';
import { rngdleRankingRolls, rngdleRollDate } from '$lib/server/games/rngdle';
import { rngdleRanking } from '$lib/server/games/rngdle-ranking';
import { resultsDuel } from '$lib/server/games/results-duel';
import { rankingRows, submittedGameDates } from '$lib/server/games/result-visibility';
import { preferredGamesFor, registeredGamePlayers } from '$lib/server/games/access';
import { currentGameDate, firstGameDate as firstDate } from '$lib/server/games/results';
import { gameFilterHref, games, isGame, isPreferredGame, preferredGameOptions, recordDate, validDate, type PreferredGame, type GameRecord } from '$lib/utils/games';
import { gamePoints, rankingPointProgression } from '$lib/utils/game-leaderboard';
import { gamePeriodFilter, requestedPeriod, resultsPeriods } from '$lib/utils/game-periods';
import { calendarMonths, calendarWeekRange } from '$lib/utils/shared/calendar';
import type { PageServerLoad } from './$types';

const gameIds = Object.keys(preferredGameOptions) as PreferredGame[];

export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
    setHeaders({ 'Cache-Control': 'private, no-store' });
    const now = new Date();
    const calendarToday = currentGameDate(undefined, now);
    const game = url.searchParams.get('game') ?? undefined;
    if (game !== undefined && !isPreferredGame(game)) error(404, 'Game not found.');
    const rngdleToday = now.toISOString().slice(0, 10);
    const today = game === 'rngdle' ? rngdleToday : currentGameDate(game, now);
    const date = url.searchParams.get('date') ?? today;
    if (date > today && date === calendarToday) {
        const query = new URLSearchParams(url.searchParams);
        query.set('date', today);
        redirect(303, gameFilterHref('/games/results', query, game));
    }
    if (!validDate(date) || date > today) error(400, 'Choose a past or current game date.');

    const viewerId = locals.user?.id;
    const preferredGames = viewerId ? await preferredGamesFor(viewerId) : gameIds;
    const availableGames = gameIds.filter(option => preferredGames.includes(option));
    if (game && !availableGames.includes(game)) redirect(303, gameFilterHref('/games/results', url.searchParams));
    const selectedGames = game ? [game] : availableGames;
    const puzzleGames = selectedGames.filter(isGame);

    const period = requestedPeriod(url.searchParams.get('tab'), resultsPeriods) ?? 'daily';
    const inPeriod = gamePeriodFilter(date);
    const { start, end } = calendarWeekRange(date);
    const month = date.slice(0, 7);
    const year = date.slice(0, 4);
    const reader = viewerId ?? 'public-games';
    const [players, histories, rngdleRecords] = await Promise.all([
        registeredGamePlayers(),
        Promise.allSettled(puzzleGames.map(game => listGames<GameRecord>(games[game].endpoint, reader))),
        selectedGames.includes('rngdle') ? rngdleRankingRolls(reader).catch(() => null) : undefined
    ]);
    const calendarFirst = (rngdleRecords ?? []).reduce<string>((first, roll) => {
        const day = rngdleRollDate(roll);
        return day < first ? day : first;
    }, firstDate);
    if (date < calendarFirst) error(400, 'Choose a past or current game date.');
    const yearStart = year + '-01-01';
    const rangeStart = period === 'weekly' ? start : period === 'monthly' ? month + '-01'
        : period === 'yearly' ? (yearStart < calendarFirst ? calendarFirst : yearStart)
        : period === 'global' ? calendarFirst : date;
    const rangeLast = period === 'weekly' ? new Date(Date.parse(end) - 86_400_000).toISOString().slice(0, 10)
        : period === 'monthly' ? calendarMonths(Number(year))[Number(date.slice(5, 7)) - 1].dates.at(-1) ?? today
        : period === 'yearly' ? year + '-12-31' : period === 'global' ? today : date;
    const rangeEnd = rangeLast < today ? rangeLast : today;
    const profiles = new Map(players.map(player => [player.id, player]));
    const calendar: Record<string, number> = {};

    const puzzleBoards = histories.map((history, index) => {
        const game = puzzleGames[index];
        const puzzleDate = currentGameDate(game, now);
        const unreleased = period === 'daily' && date > puzzleDate;
        if (history.status === 'rejected') return { game, available: false, unreleased, rows: [], progression: [], firstResult: undefined, duel: null };

        const dayRecords = new Set<string>();
        const scoped = history.value.filter(record => {
            if (!profiles.has(record.user_id)) return false;
            const day = recordDate(record);
            if (day < firstDate || day > puzzleDate) return false;
            dayRecords.add(day);
            return inPeriod(day, period, date);
        });
        for (const day of dayRecords) calendar[day] = (calendar[day] ?? 0) + 1;
        const visibleDates = submittedGameDates(history.value, locals.user?.id);
        const rows = rankingRows(scoped, profiles, visibleDates, period !== 'daily');
        const attempts = new Map<string, { date: string; points: number }[]>();
        if (period !== 'daily') {
            for (const record of scoped) {
                const playerAttempts = attempts.get(record.user_id) ?? [];
                playerAttempts.push({ date: recordDate(record), points: gamePoints(record) });
                attempts.set(record.user_id, playerAttempts);
            }
        }
        const progression = period === 'daily' ? [] : rows.map(({ player }) => ({
            player,
            totals: rankingPointProgression(attempts.get(player.id) ?? [], rangeStart, rangeEnd)
        }));
        const duel = selectedGames.length === 1 && url.searchParams.has('game')
            ? resultsDuel(game, rows, viewerId ? profiles.get(viewerId) : undefined, scoped, visibleDates, period === 'daily',
                url.searchParams.get('left'), url.searchParams.get('right'))
            : null;
        const firstResult = scoped.map(recordDate).sort()[0];
        return { game, available: true, unreleased, rows, progression, firstResult, duel };
    });

    const boards = [...puzzleBoards, ...(rngdleRecords === undefined ? [] : [(() => {
        const rolls = (rngdleRecords ?? []).filter(roll => rngdleRollDate(roll) <= rngdleToday);
        const rollDay = period === 'daily' && date === calendarToday && date > rngdleToday ? rngdleToday : date;
        const dates = new Set(rolls.map(rngdleRollDate));
        for (const day of dates) calendar[day] = (calendar[day] ?? 0) + 1;
        return {
            game: 'rngdle' as const,
            available: rngdleRecords !== null,
            date: period === 'daily' ? rollDay : undefined,
            unreleased: false,
            duel: null,
            ...rngdleRanking(rolls, profiles, viewerId, period === 'daily' ? rollDay : rangeStart,
                period === 'daily' ? rollDay : rangeEnd, period === 'daily')
        };
    })()])];
    return { firstDate: calendarFirst, today, date, period, game, viewerId, availableGames, calendar, boards, rangeStart, rangeEnd } as const;
};
