import { error, fail, redirect } from '@sveltejs/kit';
import { ApiResponseError, mediaTrackerApi } from '$lib/api/base';
import { adminReviewEndpoint, movieAdminOptions, positiveInteger, requireMediaAdmin, type AdminMovieReview } from '$lib/server/media/admin-movies';
import { validDate } from '$lib/utils/shared/calendar';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ request, params, url }) => {
    const actor = await requireMediaAdmin(request);
    const movieId = positiveInteger(params.id);
    const reviewId = positiveInteger(params.reviewId);
    if (movieId === null || reviewId === null) error(404, 'Review not found.');
    try {
        const result = await mediaTrackerApi.get<AdminMovieReview>(adminReviewEndpoint(movieId, reviewId),
            {}, actor, movieAdminOptions);
        const page = positiveInteger(url.searchParams.get('page') ?? '') ?? 1;
        return { ...result, listHref: `/admin/media/movies?page=${page}&movie=${movieId}` };
    } catch (cause) {
        if (cause instanceof ApiResponseError && cause.status === 404) error(404, 'Review not found.');
        error(503, 'Unable to load the review.');
    }
};

export const actions = {
    default: async ({ request, params, url }) => {
        const actor = await requireMediaAdmin(request);
        const movieId = positiveInteger(params.id);
        const reviewId = positiveInteger(params.reviewId);
        if (movieId === null || reviewId === null) error(404, 'Review not found.');

        const form = await request.formData();
        const field = (name: string) => String(form.get(name) ?? '').trim();
        const values = {
            watchedDate: field('watchedDate'), rating: field('rating'),
            isRewatch: form.get('isRewatch') === 'on', review: field('review')
        };
        const rating = values.rating === '' ? null : Number(values.rating);
        if (!values.review || (values.watchedDate && !validDate(values.watchedDate)) ||
            (rating !== null && (rating < 1 || rating > 10 || !Number.isInteger(rating)))) {
            return fail(400, { values, message: 'Enter review text, a valid date, and a whole-number rating from 1 to 10.' });
        }

        try {
            await mediaTrackerApi.put(adminReviewEndpoint(movieId, reviewId), {
                ...values, rating: rating === null ? null : rating / 2, watchedDate: values.watchedDate || null
            }, actor, movieAdminOptions);
        } catch (cause) {
            if (cause instanceof ApiResponseError && [400, 404].includes(cause.status)) {
                return fail(cause.status, { values, message: cause.detail || 'Check the review details and try again.' });
            }
            return fail(503, { values, message: 'Unable to save the review. Try again.' });
        }
        const page = positiveInteger(url.searchParams.get('page') ?? '') ?? 1;
        redirect(303, `/admin/media/movies?page=${page}&movie=${movieId}`);
    }
} satisfies Actions;
