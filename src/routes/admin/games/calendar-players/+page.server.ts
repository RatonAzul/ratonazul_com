import { fail } from '@sveltejs/kit';
import { calendarGamePlayers, calendarGameRepairDays, populateCalendarGameResults } from '$lib/server/calendar/game-results';
import { db } from '$lib/server/db';
import { gamePlayers } from '$lib/server/db/schema';
import { registeredGamePlayers, requireGamesAdmin } from '$lib/server/games/access';
import { games, type Game } from '$lib/utils/games';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ request }) => {
    await requireGamesAdmin(request);
    const [players, pair] = await Promise.all([registeredGamePlayers(), calendarGamePlayers()]);
    return { players, pair };
};

export const actions = {
    default: async ({ request }) => {
        const actor = await requireGamesAdmin(request);
        const form = await request.formData();
        const firstUserId = form.get('first');
        const secondUserId = form.get('second');
        if (typeof firstUserId !== 'string' || typeof secondUserId !== 'string' ||
            !firstUserId || !secondUserId || firstUserId === secondUserId) {
            return fail(400, { success: false, message: 'Choose two different players.' });
        }
        const players = await registeredGamePlayers();
        if (!players.some(player => player.id === firstUserId) || !players.some(player => player.id === secondUserId)) {
            return fail(400, { success: false, message: 'Choose two accounts that still exist.' });
        }

        const pair = { firstUserId, secondUserId };
        try {
            await db.insert(gamePlayers).values({ id: 1, ...pair })
                .onConflictDoUpdate({ target: gamePlayers.id, set: pair });
        } catch (cause) {
            console.error('Unable to save the calendar player pair', cause);
            return fail(503, { success: false, message: 'Unable to save the calendar players. Try again.' });
        }

        const outcomes = await Promise.allSettled((Object.keys(games) as Game[]).map(game =>
            populateCalendarGameResults(game, actor, calendarGameRepairDays)
        ));
        const failures = outcomes.filter(outcome => outcome.status === 'rejected');
        if (failures.length) console.error('Unable to refresh some recent calendar game events', failures.map(failure => failure.reason));
        return {
            success: true,
            message: failures.length
                ? 'Players saved. Some recent calendar events could not be refreshed yet.'
                : 'Players saved and recent calendar events refreshed.'
        };
    }
} satisfies Actions;
