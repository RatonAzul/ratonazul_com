import { error, fail, redirect } from '@sveltejs/kit';
import { ApiResponseError, mediaTrackerApi } from '$lib/api/base';
import { movieAdminOptions, positiveInteger, requireMediaAdmin, type AdminMovie } from '$lib/server/media/admin-movies';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ request, params, url }) => {
    const actor = await requireMediaAdmin(request);
    const id = positiveInteger(params.id);
    if (id === null) error(404, 'Movie not found.');
    try {
        const movie = await mediaTrackerApi.get<AdminMovie>(`/letterboxd/movies/${id}`, {}, actor, movieAdminOptions);
        const page = positiveInteger(url.searchParams.get('page') ?? '') ?? 1;
        return { movie, listHref: `/admin/media/movies?page=${page}` };
    } catch (cause) {
        if (cause instanceof ApiResponseError && cause.status === 404) error(404, 'Movie not found.');
        error(503, 'Unable to load the movie.');
    }
};

export const actions = {
    default: async ({ request, params, url }) => {
        const actor = await requireMediaAdmin(request);
        const id = positiveInteger(params.id);
        if (id === null) error(404, 'Movie not found.');
        const form = await request.formData();
        const field = (name: string) => String(form.get(name) ?? '').trim();
        const values = { title: field('title'), tmdbId: field('tmdbId'), year: field('year'), image: field('image') };

        const tmdbId = positiveInteger(values.tmdbId);
        const year = positiveInteger(values.year);
        if (!values.title || (values.tmdbId && tmdbId === null) ||
            (values.year && (year === null || year > 9999))) {
            return fail(400, { values, message: 'Enter a title and valid numbers for TMDB ID and release year.' });
        }

        try {
            await mediaTrackerApi.put(`/letterboxd/movies/${id}`, {
                title: values.title, tmdbId, year, image: values.image || null
            }, actor, movieAdminOptions);
        } catch (cause) {
            if (cause instanceof ApiResponseError && [400, 404, 409].includes(cause.status)) {
                return fail(cause.status, { values, message: cause.detail || 'Check the movie details and try again.' });
            }
            return fail(503, { values, message: 'Unable to save the movie. Try again.' });
        }

        redirect(303, `/admin/media/movies?page=${positiveInteger(url.searchParams.get('page') ?? '') ?? 1}`);
    }
} satisfies Actions;
