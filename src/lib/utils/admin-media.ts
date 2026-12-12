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


export function isRepeat(status: string) {
    return ['rewatched', 'rewatching', 'reread', 'rereading'].includes(status);
}

export function activityText(activity: { status: string; start: number | null; end: number | null }, title: string) {
    const status = activity.status;
    const range = activity.start === null ? '' : activity.end !== null && activity.start !== activity.end
        ? `${activity.start}–${activity.end}` : String(activity.start);
    if (range && /^(watched|rewatched|read|reread) (episode|chapter)s?$/.test(status)) {
        const [verb, unit] = status.split(' ');
        return `${verb[0].toUpperCase()}${verb.slice(1)} ${unit.replace(/s$/, '')}${range.includes('–') ? 's' : ''} ${range}`;
    }
    return `${status.charAt(0).toUpperCase()}${status.slice(1)} ${title}`;
}

export function progressColor(status: string) {
    switch (status) {
        case 'reading':
        case 'rereading':
        case 'watching':
        case 'rewatching':
            return 'text-yellow';
        case 'completed':
        case 'reread':
        case 'rewatched':
            return 'text-green';
        case 'dropped':
            return 'text-red';
        default:
            return 'text-gray';
    }
}
