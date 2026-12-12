import { fail, redirect } from '@sveltejs/kit';
import { ApiResponseError, mediaTrackerApi } from '$lib/api/base';
import { adminLibraryOptions, librarySessionEndpoint, libraryEndpoint, requireLibraryKind, type LibraryPage, type LibrarySyncStatus } from '$lib/server/media/admin-library';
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
    return { kind, list, sync, sessionDeleted: url.searchParams.get('removed') === 'session',
        openEntry: positiveInteger(url.searchParams.get('media') ?? '') };
};

type LegacyImportResult = { inserted: number; skipped: number };

export const actions = {
    importLegacy: async ({ request, params }) => {
        const actor = await requireMediaAdmin(request);
        const kind = requireLibraryKind(params.kind);
        if (kind === 'books') {
            return fail(404, { importError: 'Legacy import is only available for anime and manga.' });
        }

        const file = (await request.formData()).get('csv');
        if (!(file instanceof File) || !file.size) {
            return fail(400, { importError: 'Choose your legacy CSV file.' });
        }
        if (file.size > 1024 * 1024) {
            return fail(413, { importError: 'Choose a CSV file up to 1 MiB.' });
        }
        let csv: string;
        try {
            csv = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
        } catch {
            return fail(400, { importError: 'The CSV must be encoded as UTF-8.' });
        }
        try {
            const result = await mediaTrackerApi.post<LegacyImportResult>(
                `${libraryEndpoint(kind)}/legacy/import`, { csv }, actor,
                { ...adminLibraryOptions, signal: AbortSignal.timeout(63_000) }
            );
            return { importedLegacy: result };
        } catch (cause) {
            if (cause instanceof ApiResponseError && [400, 413, 502].includes(cause.status)) {
                return fail(cause.status, { importError: cause.detail || 'Unable to import this CSV.' });
            }
            return fail(503, { importError: 'Unable to import legacy sessions. Try again shortly.' });
        }
    },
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
    deleteActivity: async ({ request, params }) => {
        const actor = await requireMediaAdmin(request);
        const kind = requireLibraryKind(params.kind);
        if (kind === 'books') return fail(404, { message: 'Activity deletion is not available here.' });
        const form = await request.formData();
        const id = positiveInteger(String(form.get('id') ?? ''));
        const sessionId = positiveInteger(String(form.get('sessionId') ?? ''));
        const activityId = positiveInteger(String(form.get('activityId') ?? ''));
        if (id === null || sessionId === null || activityId === null || form.get('confirmed') !== 'yes') {
            return fail(400, { message: 'Confirm the activity deletion first.' });
        }
        try {
            await mediaTrackerApi.delete(`${librarySessionEndpoint(kind, id, sessionId)}/activities/${activityId}`, actor, adminLibraryOptions);
            return { activityDeleted: true };
        } catch (cause) {
            if (cause instanceof ApiResponseError && [400, 404, 409].includes(cause.status)) {
                return fail(cause.status, { message: cause.detail || 'Unable to remove the activity.' });
            }
            return fail(503, { message: 'Unable to remove the activity. Try again.' });
        }
    },
    deleteSession: async ({ request, params, url }) => {
        const actor = await requireMediaAdmin(request);
        const kind = requireLibraryKind(params.kind);
        if (kind === 'books') return fail(404, { message: 'Session deletion is not available here.' });
        const form = await request.formData();
        const id = positiveInteger(String(form.get('id') ?? ''));
        const sessionId = positiveInteger(String(form.get('sessionId') ?? ''));
        if (id === null || sessionId === null || form.get('confirmed') !== 'yes') {
            return fail(400, { message: 'Confirm the session deletion first.' });
        }
        try {
            await mediaTrackerApi.delete(librarySessionEndpoint(kind, id, sessionId), actor, adminLibraryOptions);
        } catch (cause) {
            if (cause instanceof ApiResponseError && cause.status === 404) {
                return fail(404, { message: 'Session not found.' });
            }
            return fail(503, { message: 'Unable to remove the session. Try again.' });
        }
        redirect(303, `/admin/media/${kind}?page=${positiveInteger(url.searchParams.get('page') ?? '') ?? 1}&media=${id}&removed=session`);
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
