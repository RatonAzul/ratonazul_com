import { calendarWeekRange } from './shared/calendar.ts';

const recentPeriods = ['daily', 'weekly', 'monthly'] as const;
export const duelPeriods = [...recentPeriods, 'global'] as const;
export const resultsPeriods = [...recentPeriods, 'yearly', 'global'] as const;
export type GamePeriod = (typeof resultsPeriods)[number];

export function requestedPeriod<P extends GamePeriod>(value: string | null, periods: readonly P[]) {
    return periods.find(period => period === value);
}

type GameDay = { day: string; puzzleDate: string };

export function gamePeriodFilter(date: string) {
    const { start, end } = calendarWeekRange(date);
    const month = date.slice(0, 7);
    const year = date.slice(0, 4);
    return (day: string, period: GamePeriod, puzzleDate: string) => {
        if (period === 'daily') return day === puzzleDate;
        if (period === 'weekly') return day >= start && day < end;
        if (period === 'monthly') return day.slice(0, 7) === month;
        if (period === 'yearly') return day.slice(0, 4) === year;
        return true;
    };
}

export function defaultGamePeriod<P extends 'global' | 'yearly'>(
    inPeriod: ReturnType<typeof gamePeriodFilter>, days: GameDay[], fallback: P
) {
    return recentPeriods.find(period => days.some(({ day, puzzleDate }) => inPeriod(day, period, puzzleDate))) ?? fallback;
}

export function sharedGameDays(entries: Iterable<{ day: string; playerId: string }>, players: readonly [string, string]) {
    const first = new Set<string>();
    const second = new Set<string>();
    for (const { day, playerId } of entries) {
        if (playerId === players[0]) first.add(day);
        else if (playerId === players[1]) second.add(day);
    }
    return [...first].filter(day => second.has(day));
}
