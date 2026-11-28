import { redirect } from '@sveltejs/kit';
import { asc, between, countDistinct, eq, sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { legacyWordleResult, legacyWordleUser, user } from '$lib/server/db/schema';
import { rankingRows } from '$lib/server/games/result-visibility';
import { rankingPointProgression } from '$lib/utils/game-leaderboard';
import { validDate } from '$lib/utils/games';
import { profileColors } from '$lib/utils/profile-colors';
import { calendarMonths, calendarWeekRange } from '$lib/utils/shared/calendar';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ locals, url, setHeaders }) => {
    setHeaders({ 'Cache-Control': 'private, no-store' });
    const tab = url.searchParams.get('tab');
    const period: 'daily' | 'weekly' | 'monthly' | 'global' = tab === 'weekly' || tab === 'monthly' || tab === 'global' ? tab : 'daily';
    const days = await db.select({ date: legacyWordleResult.date, count: countDistinct(legacyWordleResult.legacyUserId) })
        .from(legacyWordleResult).groupBy(legacyWordleResult.date).orderBy(asc(legacyWordleResult.date));
    const first = days[0]?.date;
    const last = days.at(-1)?.date;
    if (!first || !last) return { archive: null };

    const firstMonth = first.slice(0, 7) + '-01';
    const lastMonth = last.slice(0, 7);
    const date = url.searchParams.get('date') ?? last;
    if (!validDate(date) || date < firstMonth || date.slice(0, 7) > lastMonth) {
        const params = new URLSearchParams(url.searchParams);
        params.set('date', last);
        redirect(303, '/games/legacy-results?' + params);
    }

    const week = calendarWeekRange(date);
    const monthEnd = calendarMonths(Number(date.slice(0, 4)))[Number(date.slice(5, 7)) - 1].dates.at(-1) ?? date;
    const start = period === 'weekly' ? week.start : period === 'monthly' ? date.slice(0, 7) + '-01' : period === 'global' ? first : date;
    const end = period === 'weekly' ? new Date(Date.parse(week.end) - 86_400_000).toISOString().slice(0, 10)
        : period === 'monthly' ? monthEnd : period === 'global' ? last : date;
    const records = await db.select({
        id: legacyWordleResult.id,
        day: legacyWordleResult.day,
        date: legacyWordleResult.date,
        board: legacyWordleResult.board,
        score: legacyWordleResult.score,
        submittedAt: legacyWordleResult.submittedAt,
        legacyId: legacyWordleUser.id,
        legacyUsername: legacyWordleUser.username,
        profileId: legacyWordleUser.linkedUserId,
        username: user.username,
        name: user.name,
        image: sql<string | null>`case when ${user.showImage} then ${user.image} end`,
        showImage: user.showImage,
        color: user.color
    }).from(legacyWordleResult)
        .innerJoin(legacyWordleUser, eq(legacyWordleUser.id, legacyWordleResult.legacyUserId))
        .leftJoin(user, eq(user.id, legacyWordleUser.linkedUserId))
        .where(between(legacyWordleResult.date, start, end));

    const profiles = new Map(records.map(record => {
        const id = String(record.legacyId);
        return [id, {
            id, name: record.name ?? record.legacyUsername, username: record.username ?? record.legacyUsername,
            profileId: record.profileId, image: record.image, showImage: record.showImage,
            color: record.color ?? profileColors[(record.legacyId - 1) % profileColors.length]
        }];
    }));
    const rows = rankingRows(records.map(record => ({
        id: record.id, user_id: String(record.legacyId), day: record.day, date: record.date,
        board: record.board, score: record.score, created_at: record.submittedAt.replace(' ', 'T') + 'Z',
        is_simple: true, words: []
    })), profiles, new Set(days.map(day => day.date))).map(({ player, ...row }) => ({
        ...row, player, profileId: player.profileId
    }));
    const progression = period === 'daily' ? [] : rows.map(({ player, attempts }) => ({
        player,
        totals: rankingPointProgression(attempts, start, end)
    }));

    const viewerId = locals.user?.id;
    let viewer = viewerId ? rows.find(row => row.profileId === viewerId)?.player : undefined;
    if (viewerId && !viewer) {
        const [linked] = await db.select({
            legacyId: legacyWordleUser.id, legacyUsername: legacyWordleUser.username,
            name: user.name, username: user.username,
            image: sql<string | null>`case when ${user.showImage} then ${user.image} end`,
            showImage: user.showImage, color: user.color
        }).from(legacyWordleUser).innerJoin(user, eq(user.id, legacyWordleUser.linkedUserId))
            .where(eq(legacyWordleUser.linkedUserId, viewerId)).orderBy(asc(legacyWordleUser.id)).limit(1);
        if (linked) viewer = {
            id: String(linked.legacyId), profileId: viewerId,
            name: linked.name, username: linked.username ?? linked.legacyUsername,
            image: linked.image, showImage: linked.showImage, color: linked.color
        };
    }
    const counts = Object.fromEntries(days.map(day => [day.date, day.count]));
    return { archive: {
        date, period, start, end, firstMonth, lastMonth, counts, boards: [{ game: 'la-palabra-del-dia' as const, available: true, rows }],
        progression, viewer, signedIn: Boolean(viewerId)
    } };
};
