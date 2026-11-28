import { error, fail } from '@sveltejs/kit';
import { asc, eq, sql } from 'drizzle-orm';
import { db } from '$lib/server/db';
import { legacyWordleUser, user } from '$lib/server/db/schema';
import { requireGamesAdmin } from '$lib/server/games/access';
import type { Actions, PageServerLoad } from './$types';

function legacyId(value: string) {
    const id = Number(value);
    if (!/^[1-9]\d*$/.test(value) || id > 2_147_483_647) error(404, 'Legacy user not found.');
    return id;
}

export const load: PageServerLoad = async ({ request, params, setHeaders }) => {
    await requireGamesAdmin(request);
    setHeaders({ 'Cache-Control': 'private, no-store' });
    const [legacy] = await db.select().from(legacyWordleUser).where(eq(legacyWordleUser.id, legacyId(params.id)));
    if (!legacy) error(404, 'Legacy user not found.');

    const accounts = await db.select({
        id: user.id, name: user.name, username: user.username, showImage: user.showImage, color: user.color,
        image: sql<string | null>`case when ${user.showImage} then ${user.image} end`,
        emailMatch: sql<boolean>`lower(btrim(${user.email})) = ${legacy.email}`
    }).from(user).orderBy(sql`lower(btrim(${user.email})) = ${legacy.email} desc`, asc(user.name), asc(user.id));
    return { legacy, accounts };
};

export const actions = {
    link: async ({ request, params }) => {
        const actor = await requireGamesAdmin(request);
        const id = legacyId(params.id);
        const form = await request.formData();
        const selected = form.get('account');
        const previous = form.get('previous');
        if (typeof selected !== 'string' || !selected || typeof previous !== 'string') return fail(400, { message: 'Choose a current account.' });

        const target = selected === '__unlinked__' ? null : selected;
        return db.transaction(async tx => {
            const [legacy] = await tx.select({ linkedUserId: legacyWordleUser.linkedUserId }).from(legacyWordleUser)
                .where(eq(legacyWordleUser.id, id)).for('update');
            if (!legacy) error(404, 'Legacy user not found.');
            if ((legacy.linkedUserId ?? '') !== previous) return fail(409, { message: 'The link changed. Reload and try again.' });
            if (target) {
                const [account] = await tx.select({ id: user.id }).from(user).where(eq(user.id, target)).for('key share');
                if (!account) return fail(400, { message: 'That account no longer exists.' });
            }
            if (legacy.linkedUserId !== target) {
                await tx.update(legacyWordleUser).set({
                    linkedUserId: target, linkUpdatedBy: actor, linkUpdatedAt: new Date()
                }).where(eq(legacyWordleUser.id, id));
            }
            return { success: true, message: target ? 'Current account linked.' : 'Legacy account is unlinked.' };
        });
    }
} satisfies Actions;
