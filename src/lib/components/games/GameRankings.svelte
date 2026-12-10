<script lang="ts">
    import type { GamePeriod } from '$lib/utils/game-periods';
    import { formatPoints } from '$lib/utils/shared/ranking';
    import { CaretDoubleDownIcon, CaretDownIcon, CaretLeftIcon, CaretRightIcon, StarIcon } from 'phosphor-svelte';
    import { MediaQuery } from 'svelte/reactivity';
    import { authClient } from '$lib/auth-client';
    import { slide } from 'svelte/transition';
    import FilledSectionIcon from '$lib/components/shared/FilledSectionIcon.svelte';
    import RankingBoardCarousel from '$lib/components/games/RankingBoardCarousel.svelte';
    import HiddenGameBoard from '$lib/components/games/HiddenGameBoard.svelte';
    import GameBoard from '$lib/components/shared/GameBoard.svelte';
    import SectionSeparator from '$lib/components/shared/SectionSeparator.svelte';
    import UserAvatar from '$lib/components/shared/UserAvatar.svelte';
    import { preferredGameIcons } from '$lib/components/shared/game-icons';
    import { formatCalendarDate } from '$lib/utils/shared/calendar';
    import { gameFilterHref, preferredGameOptions, type PreferredGame } from '$lib/utils/games';
    import type { SelectableUser } from '$lib/components/shared/UserSelectLabel.svelte';
    import RngdleRollCard from '$lib/components/games/RngdleRollCard.svelte';
    import type { RngdleRoll } from '$lib/server/games/rngdle';
    import type { displayGameResult } from '$lib/utils/game-result-summary';

    let { boards, period, date, query, headingHref, paginate = false, rankingsHeading = false, compactHeadings = false }: {
        boards: {
            game: PreferredGame;
            available: boolean;
            date?: string;
            unreleased?: boolean;
            rows: {
                id: string;
                player: SelectableUser;
                profileId?: string | null;
                position: number | null;
                points: number | null;
                attempts: { id: string; date: string; points: number | null; board: ReturnType<typeof displayGameResult>; roll?: RngdleRoll }[];
            }[];
        }[];
        period: GamePeriod;
        date: string;
        query: string;
        headingHref?: string;
        paginate?: boolean;
        rankingsHeading?: boolean;
        compactHeadings?: boolean;
    } = $props();

    const session = authClient.useSession();
    const desktop = new MediaQuery('(width >= 64rem)');
    const columnSize = 10;
    let pageSize = $derived(desktop.current && boards.length === 1 ? 3 * columnSize : columnSize);
    let pageOffsets = $state<Partial<Record<PreferredGame, { scope: string; offset: number }>>>({});

    function pageFor(game: PreferredGame, rowCount: number) {
        const saved = pageOffsets[game];
        const offset = saved?.scope === carouselScope ? saved.offset : 0;
        return Math.min(Math.floor(offset / pageSize), Math.max(0, Math.ceil(rowCount / pageSize) - 1));
    }

    function goToPage(game: PreferredGame, page: number) {
        pageOffsets[game] = { scope: carouselScope, offset: page * pageSize };
    }

    let expandedByGame = $state<Partial<Record<PreferredGame, Record<string, boolean>>>>({});
    let expandAll = $state<Partial<Record<PreferredGame, boolean>>>({});
    let carouselSelection = $state<{ scope: string; date: string }>();
    let carouselScope = $derived(`${period}:${date}`);
    let carouselDates = $derived([...new Set(boards.flatMap(board =>
        board.rows.flatMap(row => row.attempts.map(attempt => attempt.date))
    ))].sort().reverse());
    let carouselDate = $derived(
        carouselSelection?.scope === carouselScope && carouselDates.includes(carouselSelection.date)
            ? carouselSelection.date
            : carouselDates[0]
    );

    function rankingHref(game: PreferredGame, puzzleDate?: string) {
        const params = new URLSearchParams(query);
        if (puzzleDate) params.set('date', puzzleDate);
        return headingHref ?? gameFilterHref('/games/results', params, game);
    }

    function boardId(game: PreferredGame, playerId: string) {
        return `ranking-board-${period}-${date}-${game}-${encodeURIComponent(playerId)}`;
    }

    function boardIsOpen(game: PreferredGame, id: string) {
        return expandedByGame[game]?.[id] ?? expandAll[game] ?? false;
    }

    function toggleBoard(game: PreferredGame, id: string) {
        const open = boardIsOpen(game, id);
        expandedByGame[game] ??= {};
        expandedByGame[game][id] = !open;
    }

    function setBoards(game: PreferredGame, open: boolean) {
        expandAll[game] = open;
        delete expandedByGame[game];
    }

</script>

{#if boards.length}
    <div class="grid items-start gap-4 lg:grid-cols-(--game-columns) {compactHeadings && boards.length === 4 ? 'gap-y-6' : ''}"
        style:--game-columns={`repeat(${boards.length === 4 ? 2 : boards.length}, minmax(0, 1fr))`}>
        {#each boards as board, index (board.game)}
            {@const name = preferredGameOptions[board.game].name}
            {@const page = pageFor(board.game, board.rows.length)}
            {@const pageCount = Math.max(1, Math.ceil(board.rows.length / pageSize))}
            {@const visibleRows = paginate ? board.rows.slice(page * pageSize, (page + 1) * pageSize) : board.rows}
            {@const pointDigits = visibleRows.reduce((max, row) => Math.max(max, formatPoints(row.points).length), 0)}
            {@const columns = paginate ? Array.from({ length: Math.ceil(visibleRows.length / columnSize) },
                (_, index) => visibleRows.slice(index * columnSize, (index + 1) * columnSize)) : [visibleRows]}
            {@const ids = visibleRows.filter(row => row.attempts.length > 0).map(row => boardId(board.game, row.id))}
            {@const allOpen = ids.length > 0 && ids.every(id => boardIsOpen(board.game, id))}
            {#if !compactHeadings && boards.length === 4 && index === 2}
                <SectionSeparator class="my-0! lg:col-span-full" />
            {:else if !compactHeadings && index > 0}
                <SectionSeparator class="my-0! lg:hidden" />
            {/if}
            <section class="flex min-w-0 flex-col gap-2" aria-labelledby={'ranking-' + board.game}>
                <div class="flex items-center gap-2">
                    {#if rankingsHeading}
                        <h2 id={'ranking-' + board.game}>rankings</h2>
                    {:else}
                        <h3 class="plain-h3 flex items-center gap-2" class:text-secondary={compactHeadings} id={'ranking-' + board.game}>
                            <a href={rankingHref(board.game, board.date)} aria-label={`${name} rankings`}
                                class="inline-flex items-center gap-2 hover:text-fg0">
                                <FilledSectionIcon icon={preferredGameIcons[board.game]} color="aqua" compact />
                                {name}
                            </a>
                        </h3>
                    {/if}
                    <div class="ml-auto flex items-center gap-2">
                        {#if board.date && board.date !== date}
                            <p class="hidden text-right text-meta text-gray lg:block">puzzle for {formatCalendarDate(board.date)}</p>
                        {/if}
                        {#if ids.length}
                            <button type="button" class="flex size-7 shrink-0 cursor-pointer items-center justify-center text-aqua hover:text-fg0"
                                aria-label={`${allOpen ? 'Collapse' : 'Expand'} all ${name} boards`}
                                title={allOpen ? 'collapse all boards' : 'expand all boards'}
                                aria-expanded={allOpen} aria-controls={ids.join(' ')}
                                onclick={() => setBoards(board.game, !allOpen)}>
                                <CaretDoubleDownIcon class="size-4 motion-safe:transition-transform {allOpen ? 'rotate-180' : ''}" aria-hidden="true" />
                            </button>
                        {/if}
                    </div>
                </div>
                {#if board.date && board.date !== date}
                    <p class="text-meta text-gray lg:hidden">puzzle for {formatCalendarDate(board.date)}</p>
                {/if}
                {#if board.unreleased}
                    <p class="subtitle">the puzzle opens at 06:00 Madrid time.</p>
                {:else if !board.available}
                    <p class="subtitle" role="status">unable to load results.</p>
                {:else if board.rows.length === 0}
                    <p class="subtitle">no results in this period.</p>
                {:else}
                    <div class="grid items-start gap-3 lg:grid-cols-(--ranking-columns)"
                        style:--ranking-columns={`repeat(${columns.length}, minmax(0, 1fr))`}
                        style:--ranking-points={`${Math.max(3.5, 1.25 + pointDigits * 0.6)}rem`}>
                        {#each columns as column}
                            <div class="flex min-w-0 flex-col gap-2">
                                <div class="grid grid-cols-[1.75rem_minmax(0,1fr)_var(--ranking-points)] gap-2 pr-3 pl-5 text-meta text-gray"
                                    aria-hidden="true">
                                    <span>#</span><span>player</span><span class="pl-[1.125rem] text-center">points</span>
                                </div>
                                <ul class="flex flex-col gap-2" aria-label={`${preferredGameOptions[board.game].name} standings`}>
                                    {#each column as row (row.id)}
                                        {@const profileId = row.profileId === undefined ? row.id : row.profileId}
                                        {@const ownRow = Boolean(profileId && profileId === $session.data?.user.id)}
                                        {@const id = boardId(board.game, row.id)}
                                        {@const open = boardIsOpen(board.game, id)}
                                        <li class="surface-card grid grid-cols-[1.75rem_minmax(0,1fr)_var(--ranking-points)] items-center gap-2 border-l-4
                                            py-2 pr-3 pl-4 text-secondary tabular-nums" class:bg-bg2={ownRow}
                                            style:border-left-color={`var(--${row.player.color})`}>
                                            <span><span class="sr-only">position </span>{row.position ?? '?'}</span>
                                            <div class="flex min-w-0 items-center gap-2">
                                                <UserAvatar image={row.player.image} showImage={row.player.showImage} color={row.player.color} class="size-6" />
                                                {#if profileId}
                                                    <a href={'/games/profile/' + encodeURIComponent(profileId)}
                                                        class="min-w-0 truncate hover:brightness-110" style:color={`var(--${row.player.color})`}>
                                                        {row.player.username || row.player.name}
                                                    </a>
                                                {:else}
                                                    <span class="min-w-0 truncate" style:color={`var(--${row.player.color})`}>
                                                        {row.player.username || row.player.name}
                                                    </span>
                                                {/if}
                                                {#if ownRow}
                                                    <StarIcon class="shrink-0 text-yellow" size={14} aria-label="current user" />
                                                {/if}
                                            </div>
                                            {#if row.attempts.length}
                                                <button type="button" class="group grid cursor-pointer grid-cols-[0.875rem_minmax(0,1fr)] items-center gap-1 font-semibold text-fg0"
                                                    aria-expanded={open} aria-controls={id}
                                                    aria-label={`${open ? 'Hide' : 'Show'} boards for ${row.player.username || row.player.name}${row.points === null ? ', points hidden' : `, ${formatPoints(row.points)} points`}`}
                                                    onclick={() => toggleBoard(board.game, id)}>
                                                    <CaretDownIcon class="size-3.5 text-gray group-hover:text-fg0 motion-safe:transition-transform {open ? 'rotate-180' : ''}" aria-hidden="true" />
                                                    <span class="whitespace-nowrap text-center">{formatPoints(row.points)}</span>
                                                </button>
                                                <div {id} class="col-span-3 empty:hidden">
                                                    {#if open}
                                                        <div class="flex flex-wrap justify-center gap-3 border-t border-bg3 pt-2" transition:slide={{ duration: 160 }}>
                                                            {#if period === 'daily'}
                                                                {#each row.attempts as entry (entry.id)}
                                                                    <div class="flex flex-col items-center gap-1">
                                                                        {#if entry.points !== null && row.attempts.length > 1}<span class="text-meta text-gray">{entry.points} pts</span>{/if}
                                                                        {#if entry.roll}
                                                                            <RngdleRollCard roll={entry.roll} compactMetadata={compactHeadings} />
                                                                        {:else if board.game === 'rngdle'}
                                                                            <p class="subtitle">roll hidden</p>
                                                                        {:else if entry.board}
                                                                            <GameBoard rows={entry.board.rows} words={entry.board.words}
                                                                                isaac={board.game === 'isaaconnect'} compact />
                                                                        {:else}
                                                                            <HiddenGameBoard isaac={board.game === 'isaaconnect'} />
                                                                        {/if}
                                                                    </div>
                                                                {/each}
                                                            {:else}
                                                                <RankingBoardCarousel attempts={row.attempts} isaac={board.game === 'isaaconnect'} rngdle={board.game === 'rngdle'}
                                                                    dates={carouselDates} date={carouselDate} compactMetadata={compactHeadings}
                                                                    onDateChange={date => carouselSelection = { scope: carouselScope, date }} />
                                                            {/if}
                                                        </div>
                                                    {/if}
                                                </div>
                                            {:else}
                                                <span class="pl-[1.125rem] whitespace-nowrap text-center font-semibold">{formatPoints(row.points)}<span class="sr-only"> points</span></span>
                                            {/if}
                                        </li>
                                    {/each}
                                </ul>
                            </div>
                        {/each}
                    </div>
                    {#if paginate && pageCount > 1}
                        <nav class="flex items-center justify-center gap-3 text-secondary" aria-label={`${name} ranking pages`}>
                            <button type="button" class="action-icon size-8 disabled:opacity-50"
                                disabled={page === 0} onclick={() => goToPage(board.game, page - 1)} aria-label="Previous ranking page">
                                <CaretLeftIcon class="size-4" aria-hidden="true" />
                            </button>
                            <span class="text-gray" aria-live="polite">page {page + 1} of {pageCount}</span>
                            <button type="button" class="action-icon size-8 disabled:opacity-50"
                                disabled={page >= pageCount - 1} onclick={() => goToPage(board.game, page + 1)} aria-label="Next ranking page">
                                <CaretRightIcon class="size-4" aria-hidden="true" />
                            </button>
                        </nav>
                    {/if}
                {/if}
            </section>
        {/each}
    </div>
{:else}
    <p class="subtitle">choose your preferred games on the Games page to see their rankings.</p>
{/if}
