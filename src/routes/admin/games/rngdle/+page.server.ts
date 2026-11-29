import { asc, isNotNull } from 'drizzle-orm';
import { fail, redirect } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { user } from '$lib/server/db/schema';
import { requireGamesAdmin } from '$lib/server/games/access';
import { GamesApiError } from '$lib/server/games-api';
import { importRngdleRolls, rngdleRolls, rngdleUsernameFor } from '$lib/server/games/rngdle';
import type { Actions, PageServerLoad } from './$types';

const pageSize = 30;

export const load: PageServerLoad = async ({ request, url }) => {
    const actor = await requireGamesAdmin(request);
    const players = await db.select({
        id: user.id, name: user.name, username: user.username, rngdle: user.rngdleUsername,
        image: user.image, showImage: user.showImage, color: user.color
    }).from(user).where(isNotNull(user.rngdleUsername)).orderBy(asc(user.name), asc(user.id));
    const player = players.find(player => player.id === url.searchParams.get('player')) ?? players[0];
    const requestedPage = Number(url.searchParams.get('page'));
    const currentPage = Number.isSafeInteger(requestedPage) ? Math.max(1, Math.min(requestedPage, 1000)) : 1;
    if (!player?.rngdle) return { players, player, rolls: [], currentPage, hasNext: false, unavailable: false };
    try {
        const rolls = await rngdleRolls(player.id, player.rngdle, actor, (currentPage - 1) * pageSize, pageSize + 1);
        return { players, player, rolls: rolls.slice(0, pageSize), currentPage, hasNext: rolls.length > pageSize, unavailable: false };
    } catch {
        return { players, player, rolls: [], currentPage, hasNext: false, unavailable: true };
    }
};

export const actions = {
    select: async ({ request }) => {
        await requireGamesAdmin(request);
        const player = (await request.formData()).get('player');
        if (typeof player !== 'string' || !await rngdleUsernameFor(player)) return fail(400, { message: 'Choose a linked player.' });
        redirect(303, `?player=${encodeURIComponent(player)}`);
    },
    import: async ({ request }) => {
        const actor = await requireGamesAdmin(request);
        const player = (await request.formData()).get('player');
        if (typeof player !== 'string') return fail(400, { message: 'Choose a linked player.' });
        const username = await rngdleUsernameFor(player);
        if (!username) return fail(400, { message: 'That player has no linked RNGdle username.' });
        try {
            const { count } = await importRngdleRolls(actor, player, username);
            return { success: true, message: `${count} ${count === 1 ? 'roll' : 'rolls'} synced.` };
        } catch (cause) {
            return fail(503, { message: cause instanceof GamesApiError && cause.status === 404
                ? 'RNGdle did not recognize that username.' : 'Could not import rolls from RNGdle. Try again shortly.' });
        }
    }
} satisfies Actions;
