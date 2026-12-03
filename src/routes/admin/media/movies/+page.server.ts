import { fail } from '@sveltejs/kit';
import { ApiResponseError, mediaTrackerApi } from '$lib/api/base';
import { adminReviewEndpoint, movieAdminOptions, positiveInteger, requireMediaAdmin, type AdminMoviePage } from '$lib/server/media/admin-movies';
import type { Actions, PageServerLoad } from './$types';

type ImportResult = { inserted: number; updated: number; unchanged: number };

export const load: PageServerLoad = async ({ request, url }) => {
    const actor = await requireMediaAdmin(request);
    const page = positiveInteger(url.searchParams.get('page') ?? '') ?? 1;
    const list = await mediaTrackerApi.get<AdminMoviePage>('/letterboxd/movies', { page: String(page) },
        actor, movieAdminOptions).catch(() => null);
    return { list, openMovie: positiveInteger(url.searchParams.get('movie') ?? '') };
};

export const actions = {
    import: async ({ request }) => {
        const actor = await requireMediaAdmin(request);

        const data = await request.formData();
        const file = data.get('csv');
        if (!(file instanceof File) || !file.size) {
            return fail(400, { message: 'Choose your Letterboxd reviews.csv file.' });
        }
        if (file.size > 1024 * 1024) return fail(413, { message: 'Choose a CSV file up to 1 MiB.' });

        try {
            const result = await mediaTrackerApi.post<ImportResult>('/letterboxd/import',
                { csv: await file.text() }, actor,
                { ...movieAdminOptions, signal: AbortSignal.timeout(15_000) });
            return { result };
        } catch (cause) {
            if (cause instanceof ApiResponseError && (cause.status === 400 || cause.status === 413)) {
                return fail(cause.status, { message: cause.detail || 'Check the CSV file and try again.' });
            }
            return fail(503, { message: 'The media API could not import the reviews. Try again shortly.' });
        }
    },
    sync: async ({ request }) => {
        const actor = await requireMediaAdmin(request);
        try {
            const syncResult = await mediaTrackerApi.post<ImportResult>('/letterboxd/sync', undefined, actor,
                { ...movieAdminOptions, signal: AbortSignal.timeout(12_000) });
            return { syncResult };
        } catch (cause) {
            if (cause instanceof ApiResponseError && (cause.status === 409 || cause.status === 502)) {
                return fail(cause.status, { syncError: cause.detail || 'Unable to sync Letterboxd reviews.' });
            }
            return fail(503, { syncError: 'The media API could not sync the reviews. Try again shortly.' });
        }
    },
    delete: async ({ request }) => {
        const actor = await requireMediaAdmin(request);
        const data = await request.formData();
        const id = positiveInteger(String(data.get('id') ?? ''));
        if (id === null) return fail(400, { deleteError: 'Choose a valid movie.' });
        if (data.get('confirmed') !== 'yes') return fail(400, { deleteError: 'Confirm the deletion first.' });
        try {
            await mediaTrackerApi.delete(`/letterboxd/movies/${id}`, actor, movieAdminOptions);
            return { deleted: true };
        } catch (cause) {
            if (cause instanceof ApiResponseError && cause.status === 404) {
                return fail(404, { deleteError: 'This movie has already been removed.' });
            }
            return fail(503, { deleteError: 'Unable to delete the movie. Try again.' });
        }
    },
    deleteReview: async ({ request }) => {
        const actor = await requireMediaAdmin(request);
        const data = await request.formData();
        const movieId = positiveInteger(String(data.get('id') ?? ''));
        const reviewId = positiveInteger(String(data.get('reviewId') ?? ''));
        if (movieId === null || reviewId === null) return fail(400, { deleteError: 'Choose a valid review.' });
        if (data.get('confirmed') !== 'yes') return fail(400, { deleteError: 'Confirm the deletion first.' });
        try {
            await mediaTrackerApi.delete(adminReviewEndpoint(movieId, reviewId), actor, movieAdminOptions);
            return { reviewDeleted: true };
        } catch (cause) {
            if (cause instanceof ApiResponseError && cause.status === 404) {
                return fail(404, { deleteError: 'This review has already been removed.' });
            }
            return fail(503, { deleteError: 'Unable to delete the review. Try again.' });
        }
    }
} satisfies Actions;
