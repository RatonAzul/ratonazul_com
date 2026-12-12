<script lang="ts">
    import { rngdleRarity } from '$lib/utils/rngdle-rarity';
    import type { RngdleRoll } from '$lib/server/games/rngdle';

    let { roll, side, compactMetadata = false, borderless = false }: { roll: RngdleRoll; side?: 'left' | 'right'; compactMetadata?: boolean; borderless?: boolean } = $props();
    let rarity = $derived(rngdleRarity(roll.total_score));
    const formatDate = new Intl.DateTimeFormat('en-GB', { dateStyle: 'short', timeZone: 'UTC' });
</script>

<article class="flex flex-col tabular-nums {borderless ? 'gap-1 px-2 py-1' : 'surface-card h-full gap-2 px-3 py-2'}"
    style:--roll-color={`var(--${rarity.color})`}>
    <div class="flex flex-wrap items-center gap-2 {side === 'left' ? 'flex-row-reverse' : ''}">
        <span class="px-2 py-1 text-card-title font-semibold text-bg0" style:background-color="var(--roll-color)">{roll.number}</span>
        <span class="text-meta capitalize" style:color="var(--roll-color)">{rarity.label}</span>
    </div>
    <div class="flex flex-wrap items-baseline gap-x-2 gap-y-1 {borderless ? '' : 'mt-auto'} {side === 'left' ? 'flex-row-reverse' : ''}">
        <span class="text-gray {compactMetadata ? 'text-[0.625rem]' : 'text-secondary'}">{#if !side}{roll.total_score} EP · {/if}{roll.badge_count} badges</span>
        {#if !side}
            <time datetime={roll.rolled_at} class="ml-auto text-right text-gray {compactMetadata ? 'text-[0.625rem]' : 'text-meta'}">{formatDate.format(new Date(roll.rolled_at))}</time>
        {/if}
    </div>
</article>
