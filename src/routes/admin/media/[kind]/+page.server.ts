import { fail } from '@sveltejs/kit';
import { ApiResponseError, mediaTrackerApi } from '$lib/api/base';
import { adminLibraryOptions, libraryEndpoint, requireLibraryKind, type LibraryPage, type LibrarySyncStatus } from '$lib/server/media/admin-library';
import { positiveInteger, requireMediaAdmin } from '$lib/server/media/admin-movies';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ request, params, url, depends }) => {
    const actor = await requireMediaAdmin(request);
    const kind = requireLibraryKind(params.kind);
    const page = positiveInteger(url.searchParams.get('page') ?? '') ?? 1;
    depends('admin:media-library');
    const endpoint = libraryEndpoint(kind);
    const [list, sync] = await Promise.all([
        mediaTrackerApi.get<LibraryPage>(endpoint, { page: String(page) }, actor, adminLibraryOptions).catch(() => null),
        mediaTrackerApi.get<LibrarySyncStatus>(`${endpoint}/sync`, {}, actor, adminLibraryOptions).catch(() => null)
    ]);
    return { kind, list, sync, openEntry: positiveInteger(url.searchParams.get('media') ?? '') };
};

export const actions = {
    sync: async ({ request, params }) => {
        const actor = await requireMediaAdmin(request);
        const kind = requireLibraryKind(params.kind);
        try {
            await mediaTrackerApi.post<LibrarySyncStatus>(`${libraryEndpoint(kind)}/sync`, undefined, actor, adminLibraryOptions);
            return { syncStarted: true };
        } catch {
            return fail(503, { syncError: 'Unable to start the sync. Try again shortly.' });
        }
    },
    delete: async ({ request, params }) => {
        const actor = await requireMediaAdmin(request);
        const kind = requireLibraryKind(params.kind);
        const form = await request.formData();
        const id = positiveInteger(String(form.get('id') ?? ''));
        if (id === null || form.get('confirmed') !== 'yes') return fail(400, { message: 'Confirm the deletion first.' });
        try {
            await mediaTrackerApi.delete(libraryEndpoint(kind, id), actor, adminLibraryOptions);
            return { deleted: true };
        } catch (cause) {
            if (cause instanceof ApiResponseError && cause.status === 404) {
                return fail(404, { message: 'This entry has already been removed.' });
            }
            return fail(503, { message: 'Unable to remove the entry. Try again.' });
        }
    }
} satisfies Actions;
