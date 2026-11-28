import { fail, redirect } from '@sveltejs/kit';
import { inArray } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { legacyWordleUser } from '$lib/server/db/schema';
import { requireGamesAdmin } from '$lib/server/games/access';
import { importLegacyResults, legacyResultDays, listLegacyResults, parseLegacyResults } from '$lib/server/legacy-wordle/results';
import { currentGameDate } from '$lib/server/games/results';
import { validDate } from '$lib/utils/games';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ request, url, setHeaders }) => {
    const actor = await requireGamesAdmin(request);
    setHeaders({ 'Cache-Control': 'private, no-store' });
    const records = await listLegacyResults(actor);
    const days = legacyResultDays(records);
    const first = days[0]?.date;
    const last = days.at(-1)?.date;
    if (!first || !last) return { calendar: null, results: [], today: currentGameDate() };

    const firstMonth = first.slice(0, 7) + '-01';
    const lastMonth = last.slice(0, 7);
    const selected = url.searchParams.get('date') ?? last;
    if (!validDate(selected) || selected < firstMonth || selected.slice(0, 7) > lastMonth) redirect(303, '?date=' + last);

    const daily = records.filter(record => record.date === selected);
    const userIds = [...new Set(daily.map(record => record.legacy_user_id))];
    const users = userIds.length ? await db.select({ id: legacyWordleUser.id, username: legacyWordleUser.username })
        .from(legacyWordleUser).where(inArray(legacyWordleUser.id, userIds)) : [];
    const names = new Map(users.map(user => [user.id, user.username]));
    const results = daily.sort((a, b) => a.score - b.score || a.submitted_at.localeCompare(b.submitted_at) || a.id - b.id)
        .map(record => ({
            ...record, submittedAt: record.submitted_at, legacyUserId: record.legacy_user_id,
            username: names.get(record.legacy_user_id)
        }));
    const counts = Object.fromEntries(days.map(day => [day.date, day.count]));
    return { calendar: { firstMonth, lastMonth, selected, counts }, results, today: currentGameDate() };
};

export const actions = {
    import: async ({ request }) => {
        const actor = await requireGamesAdmin(request);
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
        try {
            const summary = await importLegacyResults(records, mode === 'import', actor);
            return { summary, mode };
        } catch {
            return fail(503, { message: 'The games API could not confirm the import. You can retry the same file.' });
        }
    }
} satisfies Actions;
