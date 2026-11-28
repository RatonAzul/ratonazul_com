import { compareGamePair, isaacStatistics, wordleStatistics } from '$lib/utils/game-result-summary';
import { recordDate, type Game, type GameRecord } from '$lib/utils/games';

export function resultsDuel<Player extends { id: string }>(
    game: Game,
    rows: { player: Player }[],
    viewer: Player | undefined,
    records: GameRecord[],
    visibleDates: Set<string>,
    daily: boolean,
    leftId: string | null,
    rightId: string | null
) {
    const players = rows.map(row => row.player);
    if (viewer && !players.some(player => player.id === viewer.id)) players.push(viewer);

    const left = players.find(player => player.id === leftId) ?? viewer ?? players[0];
    const opponents = players.filter(player => player.id !== left?.id);
    const right = opponents.find(player => player.id === rightId) ?? opponents[0];
    if (!left || !right) return null;

    const ids = [left.id, right.id] as const;
    const byDay = new Map<string, GameRecord[]>();
    for (const record of records) {
        if (!ids.includes(record.user_id)) continue;
        const day = recordDate(record);
        const entries = byDay.get(day) ?? [];
        entries.push(record);
        byDay.set(day, entries);
    }

    const wins = [0, 0];
    for (const [day, entries] of byDay) {
        if (daily && !visibleDates.has(day)) continue;
        const { outcome } = compareGamePair(game, entries, ids);
        if (outcome === 'first' || outcome === 'second') wins[outcome === 'first' ? 0 : 1]++;
    }

    const statistics = ids.map(id => {
        const attempts = records.filter(record => record.user_id === id);
        if (game === 'isaaconnect') return isaacStatistics(attempts.filter(record => 'points' in record));

        const scores = new Map<string, number>();
        for (const record of attempts) {
            if (!('score' in record)) continue;
            const date = recordDate(record);
            scores.set(date, Math.min(scores.get(date) ?? 7, record.score));
        }
        return wordleStatistics([...scores.values()]);
    });

    const locked = daily && [...byDay.keys()].some(day => !visibleDates.has(day));
    return { pair: [left, right] as const, players, wins: locked ? null : wins, statistics };
}
