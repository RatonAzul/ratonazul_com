import { error } from '@sveltejs/kit';
import { isAdminMediaKind, type AdminMediaKind } from '$lib/utils/admin-media';

export const adminLibraryOptions = { claims: { manageMedia: true } };

export function libraryEndpoint(kind: AdminMediaKind, id?: number) {
    return `/adminMedia/${kind}${id === undefined ? '' : `/${id}`}`;
}

export function requireLibraryKind(kind: string) {
    if (!isAdminMediaKind(kind)) error(404, 'Media section not found.');
    return kind;
}

export type LibrarySyncStatus = { state: 'idle' | 'running' | 'succeeded' | 'failed' };

export type LibraryActivity = { id: number; status: string; date: string; start: number | null; end: number | null };

export type LibraryEntry = {
    score?: number;
    repeat?: number;
    id: number;
    title: string;
    creator: string;
    image: string;
    progress: number;
    total: number;
};

export type LibrarySession = {
    isLegacy?: boolean;
    sessionNumber?: number;
    activities?: LibraryActivity[];
    status?: string;
    rating?: number;
    progress?: number;
    id: number;
    startedDate: string;
    finishedDate: string;
    activityDate: string;
};

export function librarySessionEndpoint(kind: AdminMediaKind, id: number, sessionId: number) {
    return `${libraryEndpoint(kind, id)}/sessions/${sessionId}`;
}

export type LibraryPage = { items: (LibraryEntry & { latestSessionDate: string; status: string; sessions: (LibrarySession & { preview: string; sessionNumber?: number; isReread?: boolean; activities?: LibraryActivity[] })[] })[]; page: number; totalPages: number };
