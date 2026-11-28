<script lang="ts">
    import DuelComparison, { type ComparisonPlayer as Player } from './DuelComparison.svelte';
    import { wordleStatistics } from '$lib/utils/game-result-summary';

    type Attempt = { date: string; points: number | null };

    let { viewer, rows }: {
        viewer: Player;
        rows: { player: Player; attempts: Attempt[] }[];
    } = $props();

    let selectedLeft = $state('');
    let selectedRight = $state('');
    let players = $derived((rows.some(row => row.player.id === viewer.id)
        ? rows.map(row => row.player)
        : [...rows.map(row => row.player), viewer]).map(player => ({ ...player, profileId: player.profileId ?? null })));
    let left = $derived(players.find(player => player.id === selectedLeft) ?? { ...viewer, profileId: viewer.profileId ?? null });
    let rightOptions = $derived(players.filter(player => canDuel(player, left)));
    let right = $derived(rightOptions.find(player => player.id === selectedRight) ?? rightOptions[0]);
    let ownScores = $derived(bestScores(rows.find(row => row.player.id === left.id)?.attempts ?? []));
    let opponentScores = $derived(bestScores(rows.find(row => row.player.id === right?.id)?.attempts ?? []));
    let statistics = $derived([ownScores, opponentScores].map(scores => wordleStatistics([...scores.values()])));
    let wins = $derived.by(() => {
        const totals = [0, 0];
        for (const [date, ownScore] of ownScores) {
            const otherScore = opponentScores.get(date);
            if (otherScore === undefined || ownScore === otherScore) continue;
            totals[ownScore < otherScore ? 0 : 1]++;
        }
        return totals;
    });

    function canDuel(player: Player, other: Player) {
        return player.id !== other.id && (!other.profileId || player.profileId !== other.profileId);
    }

    function selectPlayer(side: number, id: string) {
        if (side === 0) {
            selectedRight = right?.id ?? '';
            selectedLeft = id;
        } else {
            selectedRight = id;
        }
    }

    function bestScores(attempts: Attempt[]) {
        const scores = new Map<string, number>();
        for (const { date, points } of attempts) {
            if (points !== null) scores.set(date, Math.min(scores.get(date) ?? 7, 7 - points));
        }
        return scores;
    }
</script>

{#if right}
    <DuelComparison pair={[left, right]} {players} {wins} {statistics} {selectPlayer} />
{:else}
    <p class="subtitle">no opponents have results in this period.</p>
{/if}
