<script lang="ts">
    import { TranslateIcon } from 'phosphor-svelte';
    import Body from '$lib/components/shared/Body.svelte';
    import Breadcrumbs from '$lib/components/shared/Breadcrumbs.svelte';
    import CustomH1 from '$lib/components/shared/CustomH1.svelte';
    import FilledSectionIcon from '$lib/components/shared/FilledSectionIcon.svelte';
    import { gameIcons } from '$lib/components/shared/game-icons';
    import { games } from '$lib/utils/games';
    import GameRankings from '$lib/components/games/GameRankings.svelte';
    import LegacyWordleDuel from '$lib/components/games/LegacyWordleDuel.svelte';
    import MonthPicker from '$lib/components/shared/MonthPicker.svelte';
    import RankingProgression from '$lib/components/games/RankingProgression.svelte';
    import SectionSeparator from '$lib/components/shared/SectionSeparator.svelte';
    import GameParticipationLegend, { gameParticipationDay } from '$lib/components/admin/GameParticipationLegend.svelte';
    import type { PageData } from './$types';

    let { data }: { data: PageData } = $props();
    const periods = ['daily', 'weekly', 'monthly', 'global'] as const;

    function resultsHref(date: string, period: (typeof periods)[number]) {
        const query = new URLSearchParams({ date });
        if (period !== 'daily') query.set('tab', period);
        return `?${query}`;
    }
</script>

<Body>
    <CustomH1 icon={TranslateIcon} class="mb-1!">legacy results</CustomH1>
    <Breadcrumbs items={[{ label: 'games', href: '/games' }, { label: 'legacy results' }]} label="Games breadcrumb" class="mb-2" />

    <h3 class="plain-h3 mb-3 flex items-center gap-3">
        <FilledSectionIcon icon={gameIcons['la-palabra-del-dia']} color="aqua" compact />
        {games['la-palabra-del-dia'].name}
    </h3>

    {#if data.archive}
        {@const { date, period, start, end, firstMonth, lastMonth, counts, boards, progression, viewer, signedIn } = data.archive}
        {@const query = resultsHref(date, period)}
        <div class="flex flex-col gap-4">
            <nav class="tab-nav" aria-label="Legacy results period">
                {#each periods as option (option)}
                    <a class="tab-link" href={resultsHref(date, option)} data-sveltekit-noscroll
                        aria-current={period === option ? 'page' : undefined}>{option}</a>
                {/each}
            </nav>
            <MonthPicker {date} firstDate={firstMonth} {lastMonth} continuous today=""
                id="legacy-results-months" label="Legacy results calendar" compact yearInRange plainRange
                dayHref={day => resultsHref(day, period)} dayStatus={day => gameParticipationDay(counts[day] ?? 0)}
                selection={period === 'weekly' ? 'week' : period === 'monthly' ? 'month' : 'day'}>
                <GameParticipationLegend />
            </MonthPicker>
            <SectionSeparator class="my-0!" />
            <section class="flex flex-col gap-3" aria-labelledby="legacy-rankings">
                <h2 id="legacy-rankings">rankings</h2>
                <GameRankings paginate {boards} {period} {date} {query} headingHref={query} />
            </section>
            {#if progression.length}
                <SectionSeparator class="my-0!" />
                <section class="flex flex-col gap-3" aria-labelledby="legacy-progression">
                    <h2 id="legacy-progression">points progression</h2>
                    {#key `${period}:${start}:${end}`}
                        <RankingProgression rows={progression} firstResult={data.archive.firstResult} {start} {end} viewerId={viewer?.id}
                            label="Legacy La Palabra del Día cumulative points" />
                    {/key}
                </section>
            {/if}
            <SectionSeparator class="my-0!" />
            <section class="flex flex-col gap-3" aria-labelledby="legacy-duel">
                <h2 id="legacy-duel">duel</h2>
                {#if viewer}
                    <LegacyWordleDuel {viewer} rows={boards[0].rows} />
                {:else}
                    <p class="subtitle">{signedIn ? 'Link your legacy account to compare your results.' : 'Sign in with a linked legacy account to compare your results.'}</p>
                {/if}
            </section>
        </div>
    {:else}
        <p class="subtitle">no legacy results have been imported yet.</p>
    {/if}
</Body>
