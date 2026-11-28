import { asc, eq } from 'drizzle-orm';
import { fail } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { legacyWordleUser, user } from '$lib/server/db/schema';
import { requireGamesAdmin } from '$lib/server/games/access';
import { importLegacyUsers, parseLegacyUsers } from '$lib/server/legacy-wordle/users';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ request, setHeaders }) => {
    await requireGamesAdmin(request);
    setHeaders({ 'Cache-Control': 'private, no-store' });
    const users = await db.select({
        id: legacyWordleUser.id,
        username: legacyWordleUser.username,
        email: legacyWordleUser.email,
        linkedName: user.name,
        linkedUsername: user.username
    }).from(legacyWordleUser).leftJoin(user, eq(user.id, legacyWordleUser.linkedUserId))
        .orderBy(asc(legacyWordleUser.username), asc(legacyWordleUser.id));
    return { users };
};

export const actions = {
    import: async ({ request }) => {
        await requireGamesAdmin(request);
        const form = await request.formData();
        const file = form.get('csv');
        const mode = form.get('mode');
        if (!(file instanceof File) || file.size === 0 || file.size > 1_000_000 || (mode !== 'preview' && mode !== 'import')) {
            return fail(400, { message: 'Select a CSV file smaller than 1 MB.' });
        }

        let records;
        try {
            records = parseLegacyUsers(await file.text());
        } catch (cause) {
            return fail(400, { message: cause instanceof Error ? cause.message : 'Invalid CSV file.' });
        }
        const summary = await importLegacyUsers(records, mode === 'import');
        return { summary, mode };
    }
} satisfies Actions;
