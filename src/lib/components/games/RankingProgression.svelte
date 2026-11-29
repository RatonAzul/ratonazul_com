<script lang="ts">
    import { CaretLeftIcon, CaretRightIcon } from 'phosphor-svelte';
    import { formatPoints } from '$lib/utils/shared/ranking';
    import type { SelectableUser } from '$lib/components/shared/UserSelectLabel.svelte';
    import { defaultProfileColor, isProfileColor } from '$lib/utils/profile-colors';
    import { formatCalendarDate } from '$lib/utils/shared/calendar';

    let { rows, start: rangeStart, end, label, viewerId, duel = false, epTotals, firstResult, epFirstResult }: {
        rows: { player: SelectableUser; totals: number[] }[];
        start: string;
        firstResult?: string;
        epFirstResult?: string;
        end: string;
        label: string;
        viewerId?: string;
        duel?: boolean;
        epTotals?: [number[], number[]];
    } = $props();

    const dayLength = 86_400_000;
    const daySteps = [1, 2, 5, 10, 15, 30];
    let chartViews = $derived(epTotals
        ? ['total points', 'total EP', 'difference', 'EP difference']
        : ['total points', 'difference']);
    let viewIndex = $state(0);
    let view = $derived(chartViews[viewIndex % chartViews.length]);
    let difference = $derived(view === 'difference' || view === 'EP difference');
    let epView = $derived(view === 'total EP' || view === 'EP difference');
    let unit = $derived(epView ? 'EP' : 'points');
    let start = $derived((epView ? epFirstResult : firstResult) ?? rangeStart);
    let offset = $derived((Date.parse(start) - Date.parse(rangeStart)) / dayLength);

    function cycleView(direction: number) {
        const count = chartViews.length;
        viewIndex = (viewIndex + direction + count) % count;
    }
    let chartWidth = $state(0);
    let inspectedDay = $state<number | null>(null);
    let dayCount = $derived((Date.parse(end) - Date.parse(start)) / dayLength + 1);
    const x = (day: number) => (day - (difference ? 0.5 : 0)) / dayCount * 100;
    const dateFor = (day: number) => new Date(Date.parse(start) + (day - 1) * dayLength).toISOString().slice(0, 10);
    let hoverDay = $derived(inspectedDay === null ? null : Math.min(inspectedDay, dayCount));

    function inspectDay(clientX: number, chart: SVGSVGElement) {
        const { left, width } = chart.getBoundingClientRect();
        if (width) inspectedDay = Math.min(dayCount, Math.max(1, Math.round((clientX - left) / width * dayCount + (difference ? 0.5 : 0))));
    }

    let dateTicks = $derived.by(() => {
        const spansMonths = start.slice(0, 7) !== end.slice(0, 7);
        const spacing = spansMonths ? 40 : 24;
        const minStep = Math.max(1, Math.ceil(dayCount * spacing / (chartWidth || 280)));
        const interval = daySteps.find(step => step >= minStep) ?? Math.ceil(minStep / 30) * 30;
        const days = [1];
        for (let day = 1 + interval; dayCount - day >= minStep; day += interval) days.push(day);
        if (dayCount - 1 >= minStep) days.push(dayCount);

        return days.map(day => {
            const date = dateFor(day);
            const month = Number(date.slice(5, 7));
            const number = Number(date.slice(8, 10));
            return { day, date, text: spansMonths ? `${number}/${month}` : String(number) };
        });
    });

    let hidden = $state<Record<string, boolean>>({});
    let series = $derived.by(() => {
        const colorCounts = new Map<string, number>();
        return rows.map(({ player, totals }, slot) => {
            const color = isProfileColor(player.color) ? player.color : defaultProfileColor;
            const index = colorCounts.get(color) ?? 0;
            colorCounts.set(color, index + 1);
            return {
                id: player.id,
                name: player.username || player.name,
                color: `var(--${color})`,
                dash: index === 0 ? undefined : index === 1 ? '0.5 5' : `${index * 3} 4`,
                totals: (epView && epTotals ? epTotals[slot] : totals).slice(offset)
            };
        });
    });
    let defaultPlayers = $derived.by(() => {
        const selected = new Set<string>();
        const viewer = series.find(player => player.id === viewerId);
        if (viewer) selected.add(viewer.id);
        const leader = series.find(player => player.id !== viewer?.id);
        if (leader) selected.add(leader.id);
        return selected;
    });

    function isHidden(id: string) {
        return !difference && (hidden[id] ?? (!duel && !defaultPlayers.has(id)));
    }

    let visible = $derived(series.filter(player => !isHidden(player.id)));
    let leads = $derived(duel ? series[0].totals.map((points, day) => points - series[1].totals[day]) : []);
    let peak = $derived(difference
        ? leads.reduce((max, lead) => Math.max(max, Math.abs(lead)), 0)
        : series.reduce((max, player) => Math.max(max, player.totals.at(-1) ?? 0), 0));
    let step = $derived(Math.max(1, Math.ceil(peak / (difference ? 2 : 4))));
    let upper = $derived(Math.max(step, Math.ceil(peak / step) * step));
    let lower = $derived(difference ? -upper : 0);
    let ticks = $derived(Array.from({ length: (upper - lower) / step + 1 }, (_, index) => upper - step * index));
    const y = (value: number) => (upper - value) / (upper - lower) * 100;

    let bars = $derived(difference ? leads.flatMap((lead, day) => {
        if (!lead || !day) return [];
        return [{
            day, width: 80 / dayCount, left: x(day - 0.4), top: y(Math.max(0, lead)),
            height: Math.abs(y(lead) - y(0)), color: series[lead > 0 ? 0 : 1].color
        }];
    }) : []);

    let lines = $derived(difference ? [] : visible.map(player => {
        const stroke = player.totals.map((total, index) => index === 0
            ? `M 0 ${y(total)}`
            : `H ${x(index)} V ${y(total)}`).join(' ');
        const markers = player.totals.slice(1).map((total, index) => `M ${x(index + 1)} ${y(total)} h0.0001`).join(' ');
        return { ...player, stroke, markers };
    }));
</script>

<div class="surface-card flex min-w-0 flex-col gap-3 border-l-4 border-bg2 p-3 sm:p-4">
    <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div class="flex flex-wrap gap-x-3 gap-y-1 text-meta" role="group" aria-label={label + ' players'}>
            {#each series as player (player.id)}
                {#snippet legend()}
                    <svg class="h-2 w-5 shrink-0" viewBox="0 0 20 8" aria-hidden="true">
                        <path d="M 0 4 H 20" stroke="currentColor" stroke-width="2" stroke-dasharray={difference ? undefined : player.dash} stroke-linecap="round" />
                    </svg>
                    {player.name}
                {/snippet}
                {#if difference}
                    <span class="inline-flex items-center gap-1.5 py-1" style:color={player.color}>{@render legend()}</span>
                {:else}
                    <button type="button" class="inline-flex cursor-pointer items-center gap-1.5 py-1 hover:brightness-125"
                        class:opacity-50={isHidden(player.id)} aria-pressed={!isHidden(player.id)}
                        style:color={player.color} onclick={() => hidden[player.id] = !isHidden(player.id)}>
                        {@render legend()}
                    </button>
                {/if}
            {/each}
        </div>
        {#if duel}
            <div class="ml-auto flex items-center text-meta" role="group" aria-label="Progression chart view">
                <button type="button" class="action-icon size-7 bg-transparent text-gray hover:bg-transparent hover:text-fg0"
                    aria-label="Previous chart view" onclick={() => cycleView(-1)}>
                    <CaretLeftIcon class="size-3" aria-hidden="true" />
                </button>
                <span class="w-24 text-center text-fg0" aria-live="polite">{view}</span>
                <button type="button" class="action-icon size-7 bg-transparent text-gray hover:bg-transparent hover:text-fg0"
                    aria-label="Next chart view" onclick={() => cycleView(1)}>
                    <CaretRightIcon class="size-3" aria-hidden="true" />
                </button>
            </div>
        {/if}
    </div>
    {#if visible.length}
        <div class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-2">
            <div class="-my-2 flex flex-col justify-between text-right text-meta tabular-nums text-gray" aria-hidden="true">
                {#each ticks as tick (tick)}<span>{formatPoints(Math.abs(tick))}</span>{/each}
            </div>
            <div class="relative min-w-0">
                <svg class="block h-40 w-full cursor-crosshair overflow-visible sm:h-52 lg:h-64"
                    viewBox="0 0 100 100" preserveAspectRatio="none" role="img"
                    onpointermove={(event) => inspectDay(event.clientX, event.currentTarget)}
                    onpointerdown={(event) => inspectDay(event.clientX, event.currentTarget)}
                    onpointerleave={() => inspectedDay = null} onpointercancel={() => inspectedDay = null}
                    aria-label={(difference ? `${epView ? 'EP' : 'Points'} difference from ${series[0].name}’s perspective` : epView ? 'Duel cumulative EP' : label) + '. ' + visible.map(player => `${player.name}: ${formatPoints(player.totals.at(-1) ?? 0)} ${unit}`).join('. ')}>
                    {#each ticks as tick (tick)}
                        <line x1="0" x2="100" y1={y(tick)} y2={y(tick)} stroke={difference && tick === 0 ? 'var(--gray)' : 'var(--bg3)'} vector-effect="non-scaling-stroke" />
                    {/each}
                    {#each dateTicks as tick (tick.day)}
                        <line x1={x(tick.day)} x2={x(tick.day)} y1="0" y2="103" stroke="var(--bg3)" vector-effect="non-scaling-stroke" />
                    {/each}
                    {#each bars as bar (bar.day)}
                        <rect x={bar.left} y={bar.top} width={bar.width} height={bar.height} fill={bar.color} />
                    {/each}
                    {#each lines as line (line.id)}
                        {#if line.dash}
                            <path d={line.stroke} fill="none" stroke="var(--bg1)" stroke-width="2" vector-effect="non-scaling-stroke" />
                        {/if}
                        <path d={line.stroke} fill="none" stroke={line.color} stroke-width={line.dash ? 1.5 : 3} stroke-linecap="round"
                            stroke-dasharray={line.dash} vector-effect="non-scaling-stroke" />
                        <path d={line.markers} fill="none" stroke={line.color} stroke-width="6" stroke-linecap="round"
                            vector-effect="non-scaling-stroke" />
                    {/each}
                    {#if hoverDay !== null}
                        <line x1={x(hoverDay)} x2={x(hoverDay)} y1="0" y2="100" stroke="var(--fg0)"
                            stroke-opacity="0.55" vector-effect="non-scaling-stroke" />
                    {/if}
                </svg>
                {#if hoverDay !== null}
                    {@const day = hoverDay}
                    {@const standings = visible.toSorted((a, b) => b.totals[day] - a.totals[day])}
                    <div class="pointer-events-none absolute top-2 z-10 max-w-[calc(50%-0.5rem)] border border-bg3 bg-bg0 px-2 py-1 text-meta shadow-md"
                        class:-translate-x-full={x(hoverDay) > 50}
                        style:left={x(hoverDay) > 50 ? `calc(${x(hoverDay)}% - 0.375rem)` : `calc(${x(hoverDay)}% + 0.375rem)`}>
                        <time datetime={dateFor(hoverDay)} class="text-gray">{formatCalendarDate(dateFor(hoverDay))}</time>
                        <ul class="mt-0.5 flex flex-col gap-0.5">
                            {#each standings as player (player.id)}
                                <li class="flex justify-between gap-2 tabular-nums">
                                    <span class="truncate" style:color={player.color}>{player.name}</span>
                                    <strong>{formatPoints(player.totals[day])}{epView ? ' EP' : ''}</strong>
                                </li>
                            {/each}
                        </ul>
                        {#if difference}
                            <p class="mt-0.5 text-gray">lead: {formatPoints(Math.abs(leads[day]))}{epView ? ' EP' : ''}</p>
                        {/if}
                    </div>
                {/if}
            </div>
            <div class="relative col-start-2 h-4 text-meta text-gray" bind:clientWidth={chartWidth}>
                {#each dateTicks as tick (tick.day)}
                    <time datetime={tick.date} title={formatCalendarDate(tick.date)}
                        class="absolute whitespace-nowrap tabular-nums {tick.day === dayCount ? '-translate-x-full' : '-translate-x-1/2'}"
                        style:left={`${x(tick.day)}%`}>{tick.text}</time>
                {/each}
            </div>
        </div>
    {:else}
        <p class="subtitle">select a player to show their points.</p>
    {/if}
</div>
