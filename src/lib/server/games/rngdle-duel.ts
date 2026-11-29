import type { RngdleRankingRoll, RngdleRoll } from './rngdle';

export function rngdleRollDate(roll: RngdleRoll) {
    return new Date(roll.rolled_at).toISOString().slice(0, 10);
}

type RollMatchup = {
    outcome: 'first' | 'second' | 'draw' | null;
    rolls: [RngdleRoll[], RngdleRoll[]];
    totals: [number, number];
};

export function compareRngdleDays(records: RngdleRankingRoll[], players: readonly [string, string], viewerId?: string) {
    const matchups = new Map<string, RollMatchup>();
    const visibleDates = new Set<string>();
    for (const { user_id, id, number, total_score, badge_count, rolled_at } of records) {
        const roll = { id, number, total_score, badge_count, rolled_at };
        const day = rngdleRollDate(roll);
        if (user_id === viewerId) visibleDates.add(day);
        const slot = user_id === players[0] ? 0 : user_id === players[1] ? 1 : undefined;
        if (slot === undefined) continue;
        const matchup: RollMatchup = matchups.get(day) ?? { outcome: null, rolls: [[], []], totals: [0, 0] };
        matchup.rolls[slot].push(roll);
        matchup.totals[slot] += roll.total_score;
        matchups.set(day, matchup);
    }
    for (const matchup of matchups.values()) {
        const [left, right] = matchup.totals;
        if (matchup.rolls.every(rolls => rolls.length)) {
            matchup.outcome = left === right ? 'draw' : left > right ? 'first' : 'second';
        }
    }
    return { matchups, visibleDates };
}
