import { eq, inArray, sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { gamePlayers, user } from '$lib/server/db/schema';
import { listGames } from '$lib/server/games-api';
import { currentGameDate, games, isaacDay, recordDate, type Game, type GameRecord } from '$lib/utils/games';
import { gameResultSummary } from '$lib/utils/game-result-summary';
import { calendarDate, calendarEventsRequest, firstCalendarDate, maxEventLength } from './events';

const dayLength = 86_400_000;
export const calendarGameRepairDays = 14;

type CalendarTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export function withCalendarGameLock<T>(game: Game, run: (tx: CalendarTransaction) => Promise<T>) {
    return db.transaction(async (tx) => {
        await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`calendar-game-result:${game}`})::bigint)`);
        return run(tx);
    });
}

export async function calendarGamePlayers(query: typeof db | CalendarTransaction = db) {
    const [pair] = await query.select().from(gamePlayers).where(eq(gamePlayers.id, 1));
    return pair;
}

async function playerNames(tx: CalendarTransaction) {
    const pair = await calendarGamePlayers(tx);
    if (!pair?.firstUserId || !pair.secondUserId) return new Map<string, string>();
    const ids = [pair.firstUserId, pair.secondUserId];
    const players = await tx.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, ids));
    return new Map(players.map((player) => [player.id, player.name]));
}

function summarize(game: Game, records: GameRecord[], names: Map<string, string>) {
    const summary = gameResultSummary(game, records, (id) => names.get(id));
    return Array.from(summary.replaceAll('\0', '')).slice(0, maxEventLength).join('');
}

async function publish(game: Game, date: string, summary: string, actor: string) {
    await calendarEventsRequest(`/game-results/${game}/${date}`, actor, 'PUT', { summary });
}

type GameResultType = { game: Game; type_id: number };

export async function calendarGameResultTypes(actor: string) {
    return calendarEventsRequest<GameResultType[]>('/game-result-types', actor);
}

export async function syncCalendarGameResults(game: Game, dates: string[], actor: string) {
    const calendarDates = [...new Set(dates)].filter(calendarDate);
    if (!calendarDates.length) return;

    // Serialize the read-and-publish step for concurrent saves of the same game.
    await withCalendarGameLock(game, async (tx) => {
        const names = await playerNames(tx);
        if (names.size !== 2) return;
        const outcomes = await Promise.allSettled(calendarDates.map(async date => {
            const filters: Record<string, string> = game === 'isaaconnect' ? { day: String(isaacDay(date)) } : { date };
            const records = await listGames<GameRecord>(games[game].endpoint, actor, filters);
            await publish(game, date, summarize(game, records, names), actor);
        }));
        const failure = outcomes.find(outcome => outcome.status === 'rejected');
        if (failure) throw failure.reason;
    });
}

export async function populateCalendarGameResults(game: Game, actor: string, recentDays?: number) {
    return withCalendarGameLock(game, async (tx) => {
        const mappings = await calendarGameResultTypes(actor);
        if (!mappings.some((mapping) => mapping.game === game)) return null;

        const names = await playerNames(tx);
        if (names.size !== 2) return null;
        const today = currentGameDate(game);
        const first = recentDays
            ? new Date(Date.parse(today) - (recentDays - 1) * dayLength).toISOString().slice(0, 10)
            : firstCalendarDate;
        const records = (await Promise.all([...names.keys()].map(user_id =>
            listGames<GameRecord>(games[game].endpoint, actor, { user_id })
        ))).flat();
        const lastIsaacDay = isaacDay(today);
        const byDate = new Map<string, GameRecord[]>();
        if (recentDays) {
            for (let day = Date.parse(first); day <= Date.parse(today); day += dayLength) {
                const date = new Date(day).toISOString().slice(0, 10);
                if (calendarDate(date)) byDate.set(date, []);
            }
        }
        // Include dates with stored automated events so a backfill can also remove stale summaries.
        if (!recentDays) {
            for (let year = Number(first.slice(0, 4)); year <= Number(today.slice(0, 4)); year++) {
                const dates = await calendarEventsRequest<string[]>(`/automated-dates/${year}`, actor);
                for (const date of dates) {
                    if (calendarDate(date) && date <= today) byDate.set(date, []);
                }
            }
        }
        for (const record of records) {
            if (!('date' in record) && record.day > lastIsaacDay) continue;
            const date = recordDate(record);
            if (!calendarDate(date) || date < first || date > today) continue;
            const daily = byDate.get(date);
            if (daily) daily.push(record);
            else byDate.set(date, [record]);
        }

        const summaries = [...byDate].map(([date, daily]) => ({ date, summary: summarize(game, daily, names) }));

        // Bound parallel requests and wait for all writes in each batch before
        // releasing the lock. A retry updates the same game/date events.
        const batchSize = 8;
        const failures: unknown[] = [];
        for (let offset = 0; offset < summaries.length; offset += batchSize) {
            const outcomes = await Promise.allSettled(summaries.slice(offset, offset + batchSize).map(
                ({ date, summary }) => publish(game, date, summary, actor)
            ));
            for (const outcome of outcomes) {
                if (outcome.status === 'rejected') failures.push(outcome.reason);
            }
        }
        if (failures.length) throw new AggregateError(failures, 'Some calendar events could not be synchronized.');
        return summaries.filter(({ summary }) => summary).length;
    });
}


export function startCalendarGameReconciliation() {
    const runtime = globalThis as typeof globalThis & { calendarGameReconciliation?: NodeJS.Timeout };
    if (runtime.calendarGameReconciliation) clearInterval(runtime.calendarGameReconciliation);
    let running = false;
    async function reconcile() {
        if (running) return;
        running = true;
        try {
            for (const game of Object.keys(games) as Game[]) {
                await populateCalendarGameResults(game, 'calendar-game-reconciliation', calendarGameRepairDays)
                    .catch(cause => console.error(`Unable to reconcile calendar events for ${game}`, cause));
            }
        } finally {
            running = false;
        }
    }
    runtime.calendarGameReconciliation = setInterval(() => void reconcile(), 60 * 60_000).unref();
    void reconcile();
}
