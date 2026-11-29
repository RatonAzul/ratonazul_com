<script module lang="ts">
    import type { SelectableUser } from '$lib/components/shared/UserSelectLabel.svelte';
    import type { isaacStatistics, wordleStatistics } from '$lib/utils/game-result-summary';

    export type ComparisonPlayer = SelectableUser & { color: string | null; profileId?: string | null };
    export type ComparisonStats = ReturnType<typeof wordleStatistics> | ReturnType<typeof isaacStatistics>;
</script>

<script lang="ts">
    import DuelPlayerSelect from './DuelPlayerSelect.svelte';
    import GameStatsCard from './GameStatsCard.svelte';
    import { calendarDayColors } from '$lib/utils/shared/calendar';

    let { pair, players, wins, statistics, selectPlayer }: {
        pair: readonly [ComparisonPlayer, ComparisonPlayer];
        players: ComparisonPlayer[];
        wins: number[] | null;
        statistics: ComparisonStats[];
        selectPlayer: (side: number, id: string) => void;
    } = $props();

    const percentage = new Intl.NumberFormat('en-GB', { useGrouping: false, style: 'percent', maximumFractionDigits: 0 });
    const average = new Intl.NumberFormat('en-GB', { useGrouping: false, maximumFractionDigits: 2 });
    const metrics = ['points', 'lives', 'time'] as const;
    let metricIndex = $state(0);
    let metric = $derived(metrics[metricIndex]);

    function formatAverage(value: number | null, time: boolean) {
        if (value === null) return '–';
        if (!time) return average.format(value);
        const seconds = Math.round(value);
        return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    }
</script>

<div class="grid grid-cols-2 gap-2" aria-label="Duel days won">
    {#each pair as player, index (player.id)}
        {@const opponent = pair[1 - index]}
        {@const accent = !wins || wins[index] === wins[1 - index] ? 'gray' : wins[index] > wins[1 - index] ? 'green' : 'red'}
        {@const { color, backgroundColor } = calendarDayColors(accent)}
        <DuelPlayerSelect {player}
            options={players.filter(candidate => candidate.id !== opponent.id && (!opponent.profileId || candidate.profileId !== opponent.profileId))}
            points={wins?.[index] ?? null} pointsLabel={wins?.[index] === 1 ? 'day won' : 'days won'}
            {color} {backgroundColor} right={index === 1} profileId={player.profileId}
            selectPlayer={id => selectPlayer(index, id)} />
    {/each}
</div>
<div class="grid grid-cols-2 gap-2" aria-label="Duel player statistics">
    {#each pair as player, index (player.id)}
        {@const stats = statistics[index]}
        {@const isaac = 'averagePoints' in stats ? stats : null}
        {@const value = 'average' in stats ? stats.average
            : metric === 'points' ? stats.averagePoints : metric === 'lives' ? stats.averageLives : stats.averageTime}
        <GameStatsCard name={player.username || player.name} color={player.color}
            distribution={'average' in stats ? stats.distribution : stats.distribution[metric]}
            chart={isaac ? { label: metric, cycle: direction => metricIndex = (metricIndex + direction + metrics.length) % metrics.length } : undefined}
            summary={[
                { label: 'games played', value: stats.games },
                { label: isaac ? 'average ' + metric : 'average result', value: formatAverage(value, Boolean(isaac && metric === 'time')) },
                { label: 'win rate', value: stats.games ? percentage.format((stats.games - stats.failures) / stats.games) : '–' }
            ]}
            right={index === 1} />
    {/each}
</div>
