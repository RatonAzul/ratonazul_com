<script lang="ts">
    import { enhance } from '$app/forms';
    import { CaretDownIcon, GameControllerIcon, ListNumbersIcon, MinusIcon, PlusIcon, SwordIcon, ArrowsClockwiseIcon } from 'phosphor-svelte';
    import Body from '$lib/components/shared/Body.svelte';
    import CustomH1 from '$lib/components/shared/CustomH1.svelte';
    import FilledSectionIcon from '$lib/components/shared/FilledSectionIcon.svelte';
    import SectionSeparator from '$lib/components/shared/SectionSeparator.svelte';
    import PlayerResultEditor from '$lib/components/games/PlayerResultEditor.svelte';
    import HiddenGameBoard from '$lib/components/games/HiddenGameBoard.svelte';
    import GameRankings from '$lib/components/games/GameRankings.svelte';
    import RngdleUsernameForm from '$lib/components/games/RngdleUsernameForm.svelte';
    import RngdleRollCard from '$lib/components/games/RngdleRollCard.svelte';
    import GameBoard from '$lib/components/shared/GameBoard.svelte';
    import UserAvatar from '$lib/components/shared/UserAvatar.svelte';
    import { preferredGameIcons } from '$lib/components/shared/game-icons';
    import { gameFilterHref, preferredGameOptions, type PreferredGame } from '$lib/utils/games';
    import { calendarDayColors, formatCalendarDate } from '$lib/utils/shared/calendar';
    import { duelPeriods, resultsPeriods, type GamePeriod } from '$lib/utils/game-periods';
    import type { ActionData, PageData } from './$types';

    type Duel = NonNullable<PageData['duel']>;
    type Outcome = Duel['matchups'][number]['outcome'];

    let syncingRoll = $state(false);
    let { data, form }: { data: PageData; form: ActionData } = $props();

    function lobbyQuery(section?: 'duel' | 'results', period?: GamePeriod) {
        const duel = section === 'duel' ? period : data.requestedDuel;
        const results = section === 'results' ? period : data.requestedResults;
        const query = new URLSearchParams();
        if (duel) query.set('duel', duel);
        if (results) query.set('results', results);
        return query;
    }

    function periodQuery(period: GamePeriod) {
        const query = new URLSearchParams({ date: data.date });
        if (period !== 'daily') query.set('tab', period);
        return query;
    }

    function duelGameQuery(query: URLSearchParams, date: string) {
        const params = new URLSearchParams(query);
        params.set('date', date);
        return params;
    }

    function accent(outcome: Outcome, index: number) {
        if (!outcome || outcome === 'draw') return 'gray';
        return outcome === (index === 0 ? 'first' : 'second') ? 'green' : 'red';
    }
</script>

{#snippet scoreboard(players: Duel['players'], scores: (string | number | null)[], outcome: Outcome, compact = false)}
    <div class="grid grid-cols-2 gap-2">
        {#each players as player, index (player.id)}
            {@const { color, backgroundColor } = calendarDayColors(accent(outcome, index))}
            <span class="game-tint-border surface-card flex min-w-0 items-stretch gap-1.5
                {index === 1 ? 'flex-row-reverse pr-1' : 'pl-1'}"
                style:color style:--game-border-color={color} style:background-color={backgroundColor}>
                <UserAvatar image={player.image} showImage={player.showImage} color={player.color}
                    class={compact ? 'my-1 size-6' : 'my-1 size-8 sm:size-10'} />
                <span class="min-w-0 flex-1 self-center truncate font-semibold
                    {compact ? 'text-secondary' : 'text-body sm:text-section-title'} {index === 1 ? 'pe-1 text-right' : 'ps-1'}">
                    {player.username || player.name}
                </span>
                <span class="flex shrink-0 items-center justify-center font-bold tabular-nums
                    {compact ? 'min-w-10 px-1 text-secondary sm:min-w-14' : 'w-12 text-body sm:w-20 sm:text-card-title'}"
                    style:background-color={backgroundColor}>{scores[index] ?? '-'}</span>
            </span>
        {/each}
    </div>
{/snippet}

{#snippet gameHeading(game: PreferredGame, href?: string)}
    {#snippet label()}
        <FilledSectionIcon icon={preferredGameIcons[game]} color="aqua" compact />
        {preferredGameOptions[game].name}
    {/snippet}
    <h3 class="plain-h3 flex items-center gap-2 text-secondary">
        {#if href}
            <a {href} class="inline-flex items-center gap-2 hover:text-fg0">{@render label()}</a>
        {:else}
            {@render label()}
        {/if}
    </h3>
{/snippet}

{#snippet removePreferredGame(game: PreferredGame)}
    <form method="POST" action={`?/gamePreference&${lobbyQuery()}`} use:enhance>
        <input type="hidden" name="game" value={game} />
        <button type="submit" name="mode" value="remove" class="flex size-8 cursor-pointer items-center justify-center text-gray hover:text-fg0"
            aria-label={'Remove ' + preferredGameOptions[game].name + ' from preferred games'} title="remove preferred game">
            <MinusIcon class="size-4" aria-hidden="true" />
        </button>
    </form>
{/snippet}

{#snippet periodTabs(section: 'duel' | 'results', current: GamePeriod)}
    <nav class="tab-nav" aria-label={section === 'duel' ? 'Duel period' : 'Results period'}>
        {#each (section === 'duel' ? duelPeriods : resultsPeriods) as period (period)}
            <a href={`/games?${lobbyQuery(section, period)}`} class="tab-link" data-sveltekit-noscroll
                aria-current={current === period ? 'page' : undefined}>{period}</a>
        {/each}
    </nav>
{/snippet}

{#snippet savedResult(label: string, content: import('svelte').Snippet, score?: string | number)}
    <details class="surface-card group border-l-4 border-l-blue">
        <summary class="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-secondary text-blue hover:bg-bg2">
            <span>{label}</span>
            <span class="flex items-center gap-2 font-semibold tabular-nums">
                {score ?? ''}
                <CaretDownIcon class="size-4 motion-safe:transition-transform group-open:rotate-180" aria-hidden="true" />
            </span>
        </summary>
        <div class="p-3">{@render content()}</div>
    </details>
{/snippet}

<Body>
    {@const duel = data.duel}
    {@const duelQuery = periodQuery(data.duelPeriod)}
    {@const resultsQuery = periodQuery(data.resultsPeriod)}
    {@const pairQuery = duel ? new URLSearchParams({ ...Object.fromEntries(duelQuery), first: duel.players[0].id, second: duel.players[1].id }) : duelQuery}
    {@const duelHref = `/games/duel?${pairQuery}`}
    {@const resultsHref = `/games/results?${resultsQuery}`}
    <CustomH1 icon={GameControllerIcon}>games</CustomH1>

    <section class="flex flex-col gap-3" aria-label="Submit today’s game results">
        {#if form?.warning}<p class="form-feedback text-yellow" role="status">{form.warning}</p>{/if}
        {#if data.submissions}
            {@const gameCount = data.submissions.length + Number(Boolean(data.rngdle))}
            {@const columns = gameCount === 4 ? 2 : gameCount}
            {#if data.availableGames.length}
                <div class="flex flex-wrap gap-2" role="group" aria-label="Add preferred games">
                    {#each data.availableGames as game (game)}
                        {@const Icon = preferredGameIcons[game]}
                        <form method="POST" action={`?/gamePreference&${lobbyQuery()}`} use:enhance>
                            <input type="hidden" name="game" value={game} />
                            <button type="submit" name="mode" value="add" class="button button-secondary min-h-8 px-2 py-1" aria-label={'Add ' + preferredGameOptions[game].name + ' to preferred games'}>
                                <Icon class="size-4 shrink-0" aria-hidden="true" />
                                <span>{preferredGameOptions[game].name}</span>
                                <PlusIcon class="size-3.5" aria-hidden="true" />
                            </button>
                        </form>
                    {/each}
                </div>
            {/if}
            {#if gameCount}
                <div class="grid items-start gap-3 lg:grid-cols-(--game-columns) {gameCount === 4 ? 'gap-y-6' : ''}"
                    style:--game-columns={`repeat(${columns}, minmax(0, 1fr))`}>
                    {#each data.submissions as submission (submission.game)}
                        <div class="flex min-w-0 flex-col gap-1.5">
                            <div class="flex items-center justify-between gap-2">
                                {@render gameHeading(submission.game)}
                                {@render removePreferredGame(submission.game)}
                            </div>
                            {#if !submission.available}
                                <p class="subtitle" role="status">unable to load your result.</p>
                            {:else if submission.result}
                                {@const result = submission.result}
                                {#snippet board()}
                                    <GameBoard rows={result.rows} words={result.words}
                                        isaac={submission.game === 'isaaconnect'} />
                                {/snippet}
                                {@render savedResult('result saved', board, result.score)}
                            {:else}
                                {@const failed = form?.game === submission.game && form.date === submission.date ? form.message : undefined}
                                <details class="surface-card group border-l-4 border-l-green" open={Boolean(failed)}>
                                    <summary class="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-secondary text-green hover:bg-bg2">
                                        + add result
                                        <CaretDownIcon class="size-3.5 group-open:rotate-180" aria-hidden="true" />
                                    </summary>
                                    <div class="p-3">
                                        <PlayerResultEditor game={submission.game} date={submission.date} action={`?/submitResult&${lobbyQuery()}`} message={failed} />
                                    </div>
                                </details>
                            {/if}
                        </div>
                    {/each}
                    {#if data.rngdle}
                        <div class="flex min-w-0 flex-col gap-1.5">
                            <div class="flex items-center justify-between gap-2">
                                {@render gameHeading('rngdle')}
                                {@render removePreferredGame('rngdle')}
                            </div>
                            {#if !data.rngdle.username}
                                <div class="surface-card game-tint-border [--game-border-color:var(--blue)] p-3">
                                    <RngdleUsernameForm action={`?/saveRngdle&${lobbyQuery()}`} username={null} message={form?.rngdleMessage} saved={form?.rngdleSaved} />
                                </div>
                            {:else if !data.rngdle.available}
                                <p class="subtitle">rolls are temporarily unavailable.</p>
                            {:else if data.rngdle.roll}
                                {@const roll = data.rngdle.roll}
                                {#snippet numberCard()}
                                    <RngdleRollCard {roll} />
                                {/snippet}
                                {@render savedResult('number synced', numberCard)}
                            {:else}
                                <form method="POST" action={`?/syncRngdle&${lobbyQuery()}`}
                                    use:enhance={() => {
                                        syncingRoll = true;
                                        return async ({ update }) => { try { await update(); } finally { syncingRoll = false; } };
                                    }}>
                                    <button type="submit" disabled={syncingRoll}
                                        class="surface-card-hover flex w-full cursor-pointer border-l-4 border-l-green items-center justify-between gap-2 px-3 py-2 text-secondary text-green disabled:opacity-50">
                                        {syncingRoll ? 'syncing…' : 'sync result'}
                                        <ArrowsClockwiseIcon class="size-4" aria-hidden="true" />
                                    </button>
                                </form>
                            {/if}
                            {#if data.rngdle.username && form?.rngdleMessage}
                                <p class="form-feedback {form.rngdleSaved ? 'text-green' : 'text-red'}"
                                    role={form.rngdleSaved ? 'status' : 'alert'}>{form.rngdleMessage}</p>
                            {/if}
                            {#if form?.rngdleSyncMessage}
                                <p class="form-feedback {form.rngdleSynced ? 'text-green' : 'text-red'}"
                                    role={form.rngdleSynced ? 'status' : 'alert'}>{form.rngdleSyncMessage}</p>
                            {/if}
                        </div>
                    {/if}
                </div>
            {/if}
        {:else}
            <p class="subtitle">sign in to add your results.</p>
        {/if}
    </section>

    <SectionSeparator />
    <section class="flex flex-col gap-3" aria-labelledby="lobby-duel-title">
        <h2 id="lobby-duel-title"><a href={duelHref} class="inline-flex items-center gap-2 hover:text-fg0">
            <FilledSectionIcon icon={SwordIcon} color="green" />
            duel
        </a></h2>
        {@render periodTabs('duel', data.duelPeriod)}
        {#if duel}
            {@const { players, points, matchups } = duel}
            {@const winner = !points || points[0] === points[1] ? null : points[0] > points[1] ? 'first' : 'second'}
            {@render scoreboard(players, points ?? [null, null], winner)}
            <div class="mt-2 grid gap-3 lg:grid-cols-(--game-columns) {matchups.length === 4 ? 'gap-y-6' : ''}"
                style:--game-columns={`repeat(${matchups.length === 4 ? 2 : matchups.length}, minmax(0, 1fr))`}>
                {#each matchups as matchup (matchup.game)}
                    {@const gameQuery = duelGameQuery(pairQuery, data.duelPeriod === 'daily' ? matchup.date : data.date)}
                    <div class="flex min-w-0 flex-col gap-1">
                        {@render gameHeading(matchup.game, gameFilterHref('/games/duel', gameQuery, matchup.game))}
                        {@render scoreboard(players, matchup.scores, matchup.outcome, true)}
                        {#if data.duelPeriod === 'daily' && matchup.date !== data.date}
                            <p class="text-meta text-gray">{matchup.game === 'rngdle' ? 'rolls for' : 'puzzle for'} {formatCalendarDate(matchup.date)}</p>
                        {/if}
                        {#if matchup.hidden && data.duelPeriod === 'daily' && matchup.game !== 'rngdle'}
                            <div class="grid grid-cols-2 justify-items-center gap-2">
                                {#each players as player, slot (player.id)}
                                    {#if matchup.scores[slot] !== null}
                                        <div class="surface-card row-start-1 flex w-full justify-center p-2 {slot === 0 ? 'col-start-1' : 'col-start-2'}"
                                            role="group" aria-label={player.username || player.name}>
                                            <HiddenGameBoard isaac={matchup.game === 'isaaconnect'} />
                                        </div>
                                    {/if}
                                {/each}
                            </div>
                        {/if}
                    </div>
                {/each}
            </div>
        {:else}
            <p class="subtitle">A duel needs two players with a preferred game in common.</p>
        {/if}
        <a href={duelHref} class="button button-accent mt-2 self-center">view duel</a>
    </section>

    <SectionSeparator />
    <section class="flex flex-col gap-3" aria-labelledby="lobby-results-title">
        <h2 id="lobby-results-title"><a href={resultsHref} class="inline-flex items-center gap-2 hover:text-fg0">
            <FilledSectionIcon icon={ListNumbersIcon} color="green" />
            results
        </a></h2>
        {@render periodTabs('results', data.resultsPeriod)}
        <GameRankings compactHeadings boards={data.results} period={data.resultsPeriod} date={data.date} query={`?${resultsQuery}`} />
        <div class="mt-2 flex flex-wrap justify-center gap-2">
            <a href={resultsHref} class="button button-accent">view results</a>
            <a href="/games/legacy-results" class="button button-warning">view legacy results</a>
        </div>
    </section>
</Body>
