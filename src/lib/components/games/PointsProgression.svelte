<script lang="ts">
    import RankingProgression from './RankingProgression.svelte';
    import type { SelectableUser } from '$lib/components/shared/UserSelectLabel.svelte';
    import type { pointProgression } from '$lib/utils/game-result-summary';

    let { points, players, start, end, epTotals, firstResult, epFirstResult }: {
        points: ReturnType<typeof pointProgression>;
        players: readonly [SelectableUser, SelectableUser];
        start: string;
        end: string;
        firstResult?: string;
        epFirstResult?: string;
        epTotals?: [number[], number[]];
    } = $props();

    let rows = $derived.by(() => {
        const totals = { left: [] as number[], right: [] as number[] };
        let event = 0;
        const lastDay = points.at(-1)?.position ?? 0;
        for (let day = 0; day <= lastDay; day++) {
            while (points[event + 1]?.position === day) event++;
            totals.left.push(points[event].left);
            totals.right.push(points[event].right);
        }
        return [
            { player: players[0], totals: totals.left },
            { player: players[1], totals: totals.right }
        ];
    });
</script>

<section class="flex min-w-0 flex-col gap-2" aria-labelledby="points-progression">
    <h3 class="plain-h3" id="points-progression">graphs</h3>
    <RankingProgression {rows} {start} {end} label="Duel cumulative points" {epTotals} {firstResult} {epFirstResult} duel />
</section>
