import { error, fail, redirect } from '@sveltejs/kit';
import { ApiResponseError, mediaTrackerApi } from '$lib/api/base';
import { adminLibraryOptions, librarySessionEndpoint, requireLibraryKind, type LibrarySession } from '$lib/server/media/admin-library';
import { positiveInteger, requireMediaAdmin } from '$lib/server/media/admin-movies';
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
        const { endpoint, listHref } = reviewTarget(params, url);
        const form = await request.formData();
        const review = form.get('review');
        if (typeof review !== 'string') return fail(400, { message: 'Enter valid review text.', review: '' });
        try {
            await mediaTrackerApi.put(endpoint, { review }, actor, adminLibraryOptions);
        } catch (cause) {
            if (cause instanceof ApiResponseError && [400, 404].includes(cause.status)) {
                return fail(cause.status, { message: cause.detail || 'Unable to save the review.', review });
            }
            return fail(503, { message: 'Unable to save the review. Try again.', review });
        }
        redirect(303, listHref);
    }
} satisfies Actions;
