<script lang="ts">
    import { GameControllerIcon } from 'phosphor-svelte';
    import type { Component } from 'svelte';
    import Breadcrumbs, { type BreadcrumbItem } from '$lib/components/shared/Breadcrumbs.svelte';
    import CustomH1 from '$lib/components/shared/CustomH1.svelte';
    import FilledSectionIcon from '$lib/components/shared/FilledSectionIcon.svelte';
    import { preferredGameIcons } from '$lib/components/shared/game-icons';
    import { gameFilterHref, preferredGameOptions, type PreferredGame } from '$lib/utils/games';

    let { title, items, icon, navigation }: {
        title: string;
        items: BreadcrumbItem[];
        icon?: Component<{ class?: string }>;
        navigation?: { path: '/games/duel' | '/games/results'; game?: PreferredGame; query?: string; availableGames?: PreferredGame[] };
    } = $props();

    const pages = [
        { game: undefined, name: 'all games', icon: GameControllerIcon },
        ...(Object.keys(preferredGameOptions) as PreferredGame[]).map(game => ({ game, name: preferredGameOptions[game].name, icon: preferredGameIcons[game] }))
    ];
</script>

<CustomH1 class="mb-1! flex items-center gap-2">
    {#if icon}<FilledSectionIcon {icon} color="blue" />{/if}
    {title}
</CustomH1>
<Breadcrumbs {items} label="Games breadcrumb" showSingle class="mb-2" />
<div class="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
    <nav class="flex flex-wrap gap-2" aria-label={navigation?.path === '/games/results' ? 'Results games' : 'Duel games'}>
        {#each pages.filter(entry => (!entry.game || !navigation?.availableGames || navigation.availableGames.includes(entry.game))) as entry (entry.name)}
            {@const selected = navigation !== undefined && navigation.game === entry.game}
            <a href={gameFilterHref(navigation?.path ?? '/games/duel', navigation?.query ?? '', entry.game)}
                class="inline-flex hover:brightness-110" aria-current={selected ? 'page' : undefined}
                aria-label={entry.name} title={entry.name}>
                <FilledSectionIcon icon={entry.icon} color={selected ? 'fg0' : 'aqua'} compact />
            </a>
        {/each}
    </nav>
    {#if navigation?.path === '/games/results'}
        <h3 class="plain-h3">{navigation.game ? preferredGameOptions[navigation.game].name : 'all games'}</h3>
    {/if}
</div>
