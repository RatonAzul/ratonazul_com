<script lang="ts">
    import RngdleRollCard from './RngdleRollCard.svelte';
    import type { RngdleRoll } from '$lib/server/games/rngdle';

    let { rolls }: { rolls: RngdleRoll[] } = $props();
</script>

<ul class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3" aria-label="RNGdle rolls">
    {#each rolls as roll (roll.id)}
        <li><RngdleRollCard {roll} /></li>
    {/each}
</ul>
