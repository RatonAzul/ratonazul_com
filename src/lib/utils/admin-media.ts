import { formatCalendarDate } from './shared/calendar';
import { BookOpenIcon, BooksIcon, TelevisionSimpleIcon } from 'phosphor-svelte';

export const adminMediaKinds = {
    books: { icon: BookOpenIcon, unit: 'pages', creator: 'author' },
    anime: { icon: TelevisionSimpleIcon, unit: 'episodes', creator: 'studio' },
    manga: { icon: BooksIcon, unit: 'chapters', creator: 'author' }
} as const;

export type AdminMediaKind = keyof typeof adminMediaKinds;

export function isAdminMediaKind(value: string): value is AdminMediaKind {
    return Object.hasOwn(adminMediaKinds, value);
}

export function mediaSessionDate({ startedDate, finishedDate, activityDate }: {
    startedDate: string; finishedDate: string; activityDate: string;
}) {
    if (startedDate && finishedDate && startedDate !== finishedDate) {
        return `${formatCalendarDate(startedDate)} – ${formatCalendarDate(finishedDate)}`;
    }
    const date = finishedDate || startedDate || activityDate;
    return date ? formatCalendarDate(date) : 'date unknown';
}

export const animangaSessionStatuses = {
    anime: ['watching', 'rewatching', 'completed', 'rewatched', 'paused', 'dropped'],
    manga: ['reading', 'rereading', 'completed', 'reread', 'paused', 'dropped']
};
