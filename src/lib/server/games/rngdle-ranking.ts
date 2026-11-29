import { rankingPointProgression } from '$lib/utils/game-leaderboard';
import { denseRanks } from '$lib/utils/shared/ranking';
import { rngdleRollDate, type RngdleRankingRoll, type RngdleRoll } from './rngdle';

export function rngdleRanking<Player extends { id: string }>(
    records: RngdleRankingRoll[],
    profiles: Map<string, Player>,
    viewerId: string | undefined,
    start: string,
    end: string,
    daily: boolean,
    includeProgression = true
) {
    const scoped = records.filter(roll => profiles.has(roll.user_id) && rngdleRollDate(roll) >= start && rngdleRollDate(roll) <= end);
    const visibleDates = new Set(scoped.filter(roll => roll.user_id === viewerId).map(rngdleRollDate));
    const ranked = !daily || visibleDates.has(start);
    const byPlayer = new Map<string, RngdleRankingRoll[]>();
    for (const roll of scoped) {
        const attempts = byPlayer.get(roll.user_id) ?? [];
        attempts.push(roll);
        byPlayer.set(roll.user_id, attempts);
    }
    const standings = [...byPlayer].map(([id, rolls]) => ({
        id, player: profiles.get(id)!, rolls,
        total: rolls.reduce((sum, roll) => sum + roll.total_score, 0)
    })).sort((left, right) => (ranked ? right.total - left.total : 0) || left.id.localeCompare(right.id));
    const positions = denseRanks(standings.map(row => row.total));

    const rows = standings.map(({ id, player, rolls, total }, index) => {
        const hiddenDates = new Set<string>();
        const attempts = rolls.flatMap<{ id: string; date: string; points: number | null; board: null; roll?: RngdleRoll }>(roll => {
            const date = rngdleRollDate(roll);
            if (visibleDates.has(date)) {
                const { user_id, username, ...result } = roll;
                return [{ id: roll.id, date, points: roll.total_score, board: null, roll: result }];
            }
            if (hiddenDates.has(date)) return [];
            hiddenDates.add(date);
            return [{ id: date, date, points: null, board: null, roll: undefined }];
        });
        return { id, player, position: ranked ? positions[index] : null, points: ranked ? total : null, attempts };
    });
    const progression = daily || !includeProgression ? [] : standings.map(({ player, rolls }) => {
        const byDate = new Map<string, number>();
        for (const roll of rolls) {
            const date = rngdleRollDate(roll);
            byDate.set(date, (byDate.get(date) ?? 0) + roll.total_score);
        }
        return {
            player, totals: rankingPointProgression([...byDate].map(([date, points]) => ({ date, points })), start, end)
        };
    });
    const firstResult = progression.length ? scoped.map(rngdleRollDate).sort()[0] : undefined;
    return { rows, progression, firstResult };
}
