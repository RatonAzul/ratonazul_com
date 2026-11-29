import { and, eq, isNotNull } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { gamePreference, user } from '$lib/server/db/schema';
import { gamesRequest, listGames } from '$lib/server/games-api';
import { rngdleRollDate } from './rngdle-duel';

export { rngdleRollDate };

export type RngdleRoll = {
    id: string;
    number: number;
    total_score: number;
    badge_count: number;
    rolled_at: string;
};

export type RngdleRankingRoll = RngdleRoll & { user_id: string; username: string };

export async function rngdleRankingRolls(actor: string, date?: string) {
    const [accounts, rolls] = await Promise.all([
        db.select({ id: user.id, username: user.rngdleUsername }).from(user)
            .innerJoin(gamePreference, eq(gamePreference.userId, user.id))
            .where(and(eq(gamePreference.game, 'rngdle'), isNotNull(user.rngdleUsername))),
        listGames<RngdleRankingRoll>('rngdle-rolls/rankings', actor, date ? { date } : {}, { readRngdleRankings: true })
    ]);
    const usernames = new Map(accounts.map(account => [account.id, account.username]));
    return rolls.filter(roll => usernames.get(roll.user_id) === roll.username);
}

export async function rngdleUsernameFor(userId: string) {
    const [account] = await db.select({ username: user.rngdleUsername }).from(user).where(eq(user.id, userId));
    return account?.username ?? null;
}

export async function saveRngdleUsername(request: Request, userId: string) {
    const value = (await request.formData()).get('rngdleUsername');
    if (typeof value !== 'string') return fail(400, { rngdleMessage: 'Enter an RNGdle username.' });
    const username = value.trim().toLowerCase();
    if (username && !/^[a-z0-9][a-z0-9_.-]{0,63}$/.test(username)) {
        return fail(400, { rngdleMessage: 'Enter the username from your public RNGdle profile.' });
    }
    try {
        await db.update(user).set({ rngdleUsername: username || null }).where(eq(user.id, userId));
    } catch (cause) {
        const code = (cause as { cause?: { code?: string }; code?: string });
        if ((code.cause?.code ?? code.code) !== '23505') throw cause;
        return fail(409, { rngdleMessage: 'That RNGdle username is already linked to another account.' });
    }

    if (!username) return { rngdleMessage: 'RNGdle account unlinked.', rngdleSaved: true };
    try {
        const { count } = await importRngdleRolls('rngdle-link', userId, username);
        return { rngdleMessage: `RNGdle username saved. ${count} ${count === 1 ? 'roll' : 'rolls'} synced.`, rngdleSaved: true };
    } catch {
        return { rngdleMessage: 'RNGdle username saved, but the full sync failed. Save it again in Profile → Games to retry.', rngdleSaved: false };
    }
}

export function rngdleRolls(userId: string, username: string, actor = userId, offset = 0, limit = 20) {
    const query = new URLSearchParams({ user_id: userId, username, limit: String(limit), offset: String(offset) });
    return gamesRequest<RngdleRoll[]>(`rngdle-rolls?${query}`, actor, 'GET', undefined,
        actor === userId ? {} : { manageRngdle: true });
}

export function importRngdleRolls(actor: string, userId: string, username: string, recent = false) {
    return gamesRequest<{ count: number }>('rngdle-rolls/import', actor, 'POST', { user_id: userId, username, recent }, { manageRngdle: true }, 28_000);
}

export async function syncRngdleResult(userId: string, username: string, now = new Date()) {
    const day = now.toISOString().slice(0, 10);
    async function findToday() {
        const [roll] = await rngdleRolls(userId, username, userId, 0, 1);
        return roll && rngdleRollDate(roll) === day ? roll : undefined;
    }
    const current = await findToday();
    if (current) return current;
    await gamesRequest('rngdle-rolls/import', userId, 'POST', { user_id: userId, username, recent: true },
        { syncOwnRngdle: true }, 15_000);
    return findToday();
}

export function startRngdleSync() {
    const runtime = globalThis as typeof globalThis & { rngdleSync?: NodeJS.Timeout };
    if (runtime.rngdleSync) clearInterval(runtime.rngdleSync);
    let running = false;
    async function sync() {
        if (running) return;
        running = true;
        try {
            const accounts = await db.select({ id: user.id, username: user.rngdleUsername }).from(user)
                .innerJoin(gamePreference, eq(gamePreference.userId, user.id))
                .where(and(eq(gamePreference.game, 'rngdle'), isNotNull(user.rngdleUsername)));
            for (const { id, username } of accounts) {
                if (!username) continue;
                await importRngdleRolls('rngdle-sync', id, username, true)
                    .catch(cause => console.error('Unable to sync RNGdle rolls', cause));
            }
        } catch (cause) {
            console.error('Unable to load linked RNGdle profiles', cause);
        } finally {
            running = false;
        }
    }
    runtime.rngdleSync = setInterval(() => void sync(), 30 * 60_000).unref();
    void sync();
}
