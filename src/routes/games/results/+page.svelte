<script lang="ts">
    import { resultsPeriods, type GamePeriod } from '$lib/utils/game-periods';
    import { ListNumbersIcon } from 'phosphor-svelte';
    import { goto } from '$app/navigation';
    import { page } from '$app/state';
    import DuelComparison from '$lib/components/games/DuelComparison.svelte';
    import Body from '$lib/components/shared/Body.svelte';
    import GamesPageHeader from '$lib/components/games/GamesPageHeader.svelte';
    import MonthPicker from '$lib/components/shared/MonthPicker.svelte';
    import SectionSeparator from '$lib/components/shared/SectionSeparator.svelte';
    import { gameFilterHref, preferredGameOptions } from '$lib/utils/games';
    import { calendarDayColors, interactiveEmptyCalendarDayClass } from '$lib/utils/shared/calendar';
    import type { PageData } from './$types';

    import FilledSectionIcon from '$lib/components/shared/FilledSectionIcon.svelte';
    import { preferredGameIcons } from '$lib/components/shared/game-icons';
    import RankingProgression from '$lib/components/games/RankingProgression.svelte';
    import GameRankings from '$lib/components/games/GameRankings.svelte';

    let { data }: { data: PageData } = $props();


    function resultsHref(date: string, period: GamePeriod) {
        const query = new URLSearchParams({ date });
        if (period !== 'daily') query.set('tab', period);
        if (data.game) {
            query.set('game', data.game);
            for (const side of ['left', 'right']) {
                const id = page.url.searchParams.get(side);
                if (id) query.set(side, id);
            }
        }
        return `?${query}`;
    }

    function changeDuelPlayer(pair: readonly [{ id: string }, { id: string }], side: number, id: string) {
        const url = new URL(page.url);
        url.searchParams.set('left', side === 0 ? id : pair[0].id);
        url.searchParams.set('right', side === 1 ? id : pair[1].id);
        void goto(url, { noScroll: true, keepFocus: true });
    }

    function dayStatus(day: string) {
        const count = data.calendar[day];
        return count
            ? { className: 'font-semibold hover:brightness-110', label: `${count} ${count === 1 ? 'game' : 'games'} recorded`, ...calendarDayColors('aqua') }
            : { className: interactiveEmptyCalendarDayClass, label: '' };
    }
</script>

<Body>
    {@const query = resultsHref(data.date, data.period)}
    <GamesPageHeader icon={ListNumbersIcon} title="results"
        items={[
            { label: 'games', href: '/games' },
            ...(data.game ? [{ label: 'results', href: gameFilterHref('/games/results', query) }, { label: preferredGameOptions[data.game].name }] : [{ label: 'results' }])
        ]}
        navigation={{ path: '/games/results', game: data.game, query, availableGames: data.availableGames }} />

    <div class="flex flex-col gap-4">
        <nav class="tab-nav" aria-label="Results period">
            {#each resultsPeriods as option (option)}
                <a class="tab-link" href={resultsHref(data.date, option)} data-sveltekit-noscroll
                    aria-current={data.period === option ? 'page' : undefined}>{option}</a>
            {/each}
        </nav>
        <MonthPicker date={data.date} firstDate={data.firstDate} today={data.today} lastDate={data.today}
            continuous id="standings-calendar" label="Results calendar"
            compact yearInRange plainRange dayHref={day => resultsHref(day, data.period)}
            selection={data.period === 'weekly' ? 'week' : data.period === 'monthly' ? 'month' : 'day'} {dayStatus} />
        <SectionSeparator class="my-0!" />

        <section class="flex flex-col gap-3"
            aria-labelledby={data.game ? 'ranking-' + data.game : 'results-rankings'}>
            {#if !data.game}<h2 id="results-rankings">rankings</h2>{/if}
            <GameRankings paginate rankingsHeading={Boolean(data.game)} boards={data.boards} period={data.period} date={data.date} {query} />
        </section>

        {#if data.period !== 'daily' && data.boards.length}
            <SectionSeparator class="my-0!" />
            <section class="flex flex-col gap-3" aria-labelledby="results-progression">
                <h2 id="results-progression">points progression</h2>
                <div class="grid items-start gap-4 lg:grid-cols-(--game-columns)"
                    style:--game-columns={`repeat(${data.boards.length === 4 ? 2 : data.boards.length}, minmax(0, 1fr))`}>
                    {#each data.boards as board, index (board.game)}
                        {@const name = preferredGameOptions[board.game].name}
                        {#if index > 0}<SectionSeparator class="my-0! lg:hidden" />{/if}
                        <section class="flex min-w-0 flex-col gap-2" aria-labelledby={data.game ? undefined : 'progression-' + board.game}>
                            {#if !data.game}
                                <h3 class="plain-h3 flex items-center gap-2" id={'progression-' + board.game}>
                                    <FilledSectionIcon icon={preferredGameIcons[board.game]} color="aqua" compact />
                                    {name}
                                </h3>
                            {/if}
                            {#if !board.available}
                                <p class="subtitle">unable to load results.</p>
                            {:else if !board.rows.length}
                                <p class="subtitle">no results in this period.</p>
                            {:else}
                                <RankingProgression rows={board.progression} firstResult={board.firstResult} start={data.rangeStart} end={data.rangeEnd}
                                    viewerId={data.viewerId} label={`${name} cumulative points`} />
                            {/if}
                        </section>
                    {/each}
                </div>
            </section>
        {/if}
        {#if data.game && data.game !== 'rngdle' && data.boards[0]?.available}
            {@const duel = data.boards[0].duel}
            <SectionSeparator class="my-0!" />
            <section class="flex flex-col gap-3" aria-labelledby="results-duel">
                <h2 id="results-duel">duel</h2>
                {#if duel}
                    <DuelComparison {...duel} selectPlayer={(side, id) => changeDuelPlayer(duel.pair, side, id)} />
                {:else}
                    <p class="subtitle">a duel needs two players with results in this period.</p>
                {/if}
            </section>
        {/if}
    </div>
</Body>
