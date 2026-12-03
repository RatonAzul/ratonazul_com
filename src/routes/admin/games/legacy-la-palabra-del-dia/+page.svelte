<script lang="ts">
    import { TranslateIcon } from 'phosphor-svelte';
    import GameParticipationLegend, { gameParticipationDay } from '$lib/components/admin/GameParticipationLegend.svelte';
    import LegacyCsvImport from '$lib/components/admin/LegacyCsvImport.svelte';
    import Body from '$lib/components/shared/Body.svelte';
    import GameBoard from '$lib/components/shared/GameBoard.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import MonthPicker from '$lib/components/shared/MonthPicker.svelte';
    import SectionSeparator from '$lib/components/shared/SectionSeparator.svelte';
    import { formatCalendarDate } from '$lib/utils/shared/calendar';
    import type { ActionData, PageData } from './$types';

    let { data, form }: { data: PageData; form: ActionData } = $props();

</script>

<Body>
    <H1WithBreadCrumb icon={TranslateIcon} items={[
        { label: 'admin', href: '/admin' }, { label: 'games', href: '/admin/games' }, { label: 'legacy la palabra del día' }
    ]}>legacy la palabra del día</H1WithBreadCrumb>

    {#if data.calendar}
        {@const { firstMonth, lastMonth, selected } = data.calendar}
        <MonthPicker date={selected} firstDate={firstMonth} {lastMonth} lastYear={Number(lastMonth.slice(0, 4))}
            today={data.today} plainRange id="legacy-results-calendar" label="Legacy results calendar"
            dayStatus={(day) => gameParticipationDay(data.calendar?.counts[day] ?? 0, day > data.today)}>
            <GameParticipationLegend />
        </MonthPicker>
        <SectionSeparator />
        <section class="flex flex-col gap-3" aria-labelledby="legacy-day">
            <h2 id="legacy-day"><time datetime={selected}>{formatCalendarDate(selected)}</time>{#if data.results.length} · #{data.results[0].day}{/if}</h2>
            <p class="subtitle">{data.results.length} {data.results.length === 1 ? 'submission' : 'submissions'}</p>
            <div class="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-2">
                {#each data.results as record (record.id)}
                    <article class="surface-card flex min-w-0 flex-col gap-1.5 border-l-4 border-green p-2">
                        <div class="flex items-baseline justify-between gap-1.5">
                            <h3 class="plain-h3 min-w-0 truncate text-secondary">
                                {#if record.username}
                                    <a class="hover:text-fg0" href={`/admin/users/legacy/${record.legacyUserId}`}>{record.username}</a>
                                {:else}
                                    legacy user #{record.legacyUserId}
                                {/if}
                            </h3>
                            <span class="shrink-0 text-meta font-semibold {record.score === 7 ? 'text-red' : 'text-green'}">
                                {record.score === 7 ? 'X' : record.score}/6
                            </span>
                        </div>
                        <GameBoard rows={record.board.match(/.{5}/g) ?? []} compact />
                        <p class="text-meta text-gray">#{record.id} · <time datetime={record.submittedAt.replace(' ', 'T')}>
                            {formatCalendarDate(record.submittedAt.slice(0, 10))} {record.submittedAt.slice(11, 16)}
                        </time></p>
                    </article>
                {/each}
            </div>
        </section>
        <SectionSeparator />
    {/if}

    <section class="flex flex-col gap-3" aria-labelledby="legacy-result-import">
        <h2 id="legacy-result-import">import results</h2>
        <LegacyCsvImport columns="CSV with id, day, board, score, user_id, and created_at columns"
            importLabel="import results" feedback={form} />
    </section>
</Body>
