import { fail, redirect } from '@sveltejs/kit';
import { asc, countDistinct, eq } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { legacyWordleResult, legacyWordleUser } from '$lib/server/db/schema';
import { requireGamesAdmin } from '$lib/server/games/access';
import { importLegacyResults, parseLegacyResults } from '$lib/server/legacy-wordle/results';
import { currentGameDate } from '$lib/server/games/results';
import { validDate } from '$lib/utils/games';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ request, url, setHeaders }) => {
    await requireGamesAdmin(request);
    setHeaders({ 'Cache-Control': 'private, no-store' });
    const days = await db.select({ date: legacyWordleResult.date, count: countDistinct(legacyWordleResult.legacyUserId) })
        .from(legacyWordleResult).groupBy(legacyWordleResult.date).orderBy(asc(legacyWordleResult.date));
    const first = days[0]?.date;
    const last = days.at(-1)?.date;
    if (!first || !last) return { calendar: null, results: [], today: currentGameDate() };

    const firstMonth = first.slice(0, 7) + '-01';
    const lastMonth = last.slice(0, 7);
    const selected = url.searchParams.get('date') ?? last;
    if (!validDate(selected) || selected < firstMonth || selected.slice(0, 7) > lastMonth) redirect(303, '?date=' + last);

    const results = await db.select({
        id: legacyWordleResult.id, day: legacyWordleResult.day, board: legacyWordleResult.board,
        score: legacyWordleResult.score, submittedAt: legacyWordleResult.submittedAt,
        legacyUserId: legacyWordleUser.id, username: legacyWordleUser.username
    }).from(legacyWordleResult).innerJoin(legacyWordleUser, eq(legacyWordleUser.id, legacyWordleResult.legacyUserId))
        .where(eq(legacyWordleResult.date, selected))
        .orderBy(asc(legacyWordleResult.score), asc(legacyWordleResult.submittedAt), asc(legacyWordleResult.id));
    const counts = Object.fromEntries(days.map(day => [day.date, day.count]));
    return { calendar: { firstMonth, lastMonth, selected, counts }, results, today: currentGameDate() };
};

export const actions = {
    import: async ({ request }) => {
        await requireGamesAdmin(request);
        const form = await request.formData();
        const file = form.get('csv');
        const mode = form.get('mode');
        if (!(file instanceof File) || !file.size || file.size > 500_000 || (mode !== 'preview' && mode !== 'import')) {
            return fail(400, { message: 'Select a CSV file smaller than 500 KB.' });
        }
        let records;
        try {
            records = parseLegacyResults(await file.text());
        } catch (cause) {
            return fail(400, { message: cause instanceof Error ? cause.message : 'Invalid CSV file.' });
        }
        const summary = await importLegacyResults(records, mode === 'import');
        return { summary, mode };
    }
} satisfies Actions;
