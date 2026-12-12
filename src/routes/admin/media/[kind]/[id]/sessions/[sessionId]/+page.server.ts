import { error, fail, redirect } from '@sveltejs/kit';
import { ApiResponseError, mediaTrackerApi } from '$lib/api/base';
import { adminLibraryOptions, librarySessionEndpoint, requireLibraryKind, type LibrarySession } from '$lib/server/media/admin-library';
import { positiveInteger, requireMediaAdmin } from '$lib/server/media/admin-movies';
import { animangaSessionStatuses } from '$lib/utils/admin-media';
import type { Actions, PageServerLoad } from './$types';

function reviewTarget(params: { kind: string; id: string; sessionId: string }, url: URL) {
    const kind = requireLibraryKind(params.kind);
    const id = positiveInteger(params.id);
    const sessionId = positiveInteger(params.sessionId);
    if (id === null || sessionId === null) error(404, 'Session not found.');
    const page = positiveInteger(url.searchParams.get('page') ?? '') ?? 1;
    return {
        kind,
        endpoint: librarySessionEndpoint(kind, id, sessionId),
        listHref: `/admin/media/${kind}?page=${page}&media=${id}`
    };
}

export const load: PageServerLoad = async ({ request, params, url }) => {
    const actor = await requireMediaAdmin(request);
    const { kind, endpoint, listHref } = reviewTarget(params, url);
    try {
        const result = await mediaTrackerApi.get<{ title: string; session: LibrarySession & { review: string } }>(
            endpoint, {}, actor, adminLibraryOptions
        );
        return { ...result, kind, listHref };
    } catch (cause) {
        if (cause instanceof ApiResponseError && cause.status === 404) error(404, 'Session not found.');
        error(503, 'Unable to load the session.');
    }
};

export const actions = {
    default: async ({ request, params, url }) => {
        const actor = await requireMediaAdmin(request);
        const { kind, endpoint, listHref } = reviewTarget(params, url);
        const form = await request.formData();
        const field = (name: string) => String(form.get(name) ?? '').trim();
        const values = { review: field('review'), status: field('status'), rating: field('rating'), progress: field('progress') };
        const rating = values.rating === '' ? null : Number(values.rating);
        const progress = values.progress === '' ? null : Number(values.progress);
        if (typeof form.get('review') !== 'string' || (kind !== 'books' && (
            !animangaSessionStatuses[kind].includes(values.status) ||
            (rating !== null && (!Number.isFinite(rating) || rating < 0 || rating > 10)) ||
            (progress !== null && (!Number.isInteger(progress) || progress < 0 || progress > 1000000))
        ))) return fail(400, { message: 'Enter a valid status, rating, progress and review.', values });
        try {
            await mediaTrackerApi.put(endpoint, kind === 'books' ? { review: values.review } : { ...values, rating, progress }, actor, adminLibraryOptions);
        } catch (cause) {
            if (cause instanceof ApiResponseError && [400, 404].includes(cause.status)) {
                return fail(cause.status, { message: cause.detail || 'Unable to save the session.', values });
            }
            return fail(503, { message: 'Unable to save the session. Try again.', values });
        }
        redirect(303, listHref);
    }
} satisfies Actions;
