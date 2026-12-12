import { error, fail, redirect } from '@sveltejs/kit';
import { ApiResponseError, mediaTrackerApi } from '$lib/api/base';
import { adminLibraryOptions, libraryEndpoint, requireLibraryKind, type LibraryEntry } from '$lib/server/media/admin-library';
import { positiveInteger, requireMediaAdmin } from '$lib/server/media/admin-movies';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ request, params, url }) => {
    const actor = await requireMediaAdmin(request);
    const kind = requireLibraryKind(params.kind);
    const id = positiveInteger(params.id);
    if (id === null) error(404, 'Media entry not found.');
    const page = positiveInteger(url.searchParams.get('page') ?? '') ?? 1;
    try {
        const item = await mediaTrackerApi.get<LibraryEntry>(libraryEndpoint(kind, id), {}, actor, adminLibraryOptions);
        return { kind, item, listHref: `/admin/media/${kind}?page=${page}` };
    } catch (cause) {
        if (cause instanceof ApiResponseError && cause.status === 404) error(404, 'Media entry not found.');
        error(503, 'Unable to load the media entry.');
    }
};

export const actions = {
    default: async ({ request, params, url }) => {
        const actor = await requireMediaAdmin(request);
        const kind = requireLibraryKind(params.kind);
        const id = positiveInteger(params.id);
        if (id === null) error(404, 'Media entry not found.');
        const form = await request.formData();
        const field = (name: string) => String(form.get(name) ?? '').trim();
        const values = {
            title: field('title'), creator: field('creator'), image: field('image'), progress: field('progress'),
            total: field('total'), score: field('score'), repeat: field('repeat')
        };
        const progress = values.progress === '' ? null : Number(values.progress);
        const total = values.total === '' ? null : Number(values.total);
        const score = values.score === '' ? null : Number(values.score);
        const repeat = values.repeat === '' ? null : Number(values.repeat);
        if (kind !== 'books' && (progress === null || !Number.isInteger(progress) || progress < 0 || progress > 1000000 ||
            score === null || !Number.isFinite(score) || score < 0 || score > 10 ||
            repeat === null || !Number.isInteger(repeat) || repeat < 0 || repeat > 1000000)) {
            return fail(400, { values, message: 'Enter valid progress, score (0–10), and repeats.' });
        }
        if (kind === 'books' && (!values.title || (progress !== null && (!Number.isInteger(progress) || progress < 0)) ||
            (total !== null && (!Number.isInteger(total) || total < 1)))) {
            return fail(400, { values, message: 'Enter a title and valid progress numbers.' });
        }
        try {
            const endpoint = libraryEndpoint(kind, id);
            await mediaTrackerApi.put(
                kind === 'books' ? endpoint : `${endpoint}/user-data`,
                kind === 'books' ? { ...values, progress, total } : { progress, score, repeat },
                actor, adminLibraryOptions
            );
        } catch (cause) {
            if (cause instanceof ApiResponseError && [400, 404].includes(cause.status)) {
                return fail(cause.status, { values, message: cause.detail || 'Check the media details and try again.' });
            }
            return fail(503, { values, message: 'Unable to save the entry. Try again.' });
        }
        redirect(303, `/admin/media/${kind}?page=${positiveInteger(url.searchParams.get('page') ?? '') ?? 1}`);
    }
} satisfies Actions;
