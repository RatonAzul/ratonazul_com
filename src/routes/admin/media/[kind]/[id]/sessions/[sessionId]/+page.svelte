<script lang="ts">
    import { page } from '$app/state';
    import { CaretDownIcon } from 'phosphor-svelte';
    import MediaHistoryCard from '$lib/components/admin/MediaHistoryCard.svelte';
    import SettingsCheckbox from '$lib/components/shared/SettingsCheckbox.svelte';
    import { formatCalendarDate } from '$lib/utils/shared/calendar';
    import type { OperationRow } from './+page.server';
    import SessionSource from '$lib/components/admin/SessionSource.svelte';
    import FormSelect from '$lib/components/shared/FormSelect.svelte';
    import Body from '$lib/components/shared/Body.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import { activityText, adminMediaKinds, animangaSessionStatuses, isRepeat, mediaSessionDate, progressColor } from '$lib/utils/admin-media';
    import type { ActionData, PageData } from './$types';

    let { data, form }: { data: PageData; form: ActionData } = $props();
    let current = $derived(data.siblings?.find((session) => session.id === data.session.id));
    let others = $derived(data.siblings?.filter((session) => session.id !== data.session.id && !session.isLegacy) ?? []);
    const label = (id: number) => {
        const session = data.siblings?.find((item) => item.id === id);
        return session ? `session ${session.sessionNumber} · ${mediaSessionDate(session)}` : `session ${id}`;
    };
    let options = $derived(others.map((session) => ({
        value: String(session.id), label: `A · ${label(session.id)} · ${session.status}`
    })));
    const day = (value: string | null) => value?.slice(0, 10) ?? '';
</script>

{#snippet previewCard(row: OperationRow, stage: 'before' | 'after', mode: string, selected: (number | null)[])}
    {@const original = data.siblings?.find((session) => session.id === row.id)}
    {@const role = mode === 'move'
        ? row.id === data.session.id ? 'source' : 'destination'
        : row.id === data.session.id ? 'kept' : 'absorbed'}
    {@const title = original?.sessionNumber ? `session ${original.sessionNumber}` : `session ${row.id}`}
    {@const dates = `${day(row.start) ? formatCalendarDate(day(row.start)) : '–'} – ${day(row.finish) ? formatCalendarDate(day(row.finish)) : '–'}`}
    {#snippet activities()}
        <ol class="grid gap-1.5 text-meta">
            {#each row.activities as activity (activity.id)}
                <li class="flex flex-wrap items-baseline gap-x-2">
                    <time datetime={day(activity.date)} class="text-gray">{formatCalendarDate(day(activity.date))}</time>
                    <span>{activityText(activity, data.title)}</span>
                    {#if selected.includes(activity.id)}
                        <span class="text-aqua">{stage === 'after' ? 'moved here' : 'selected to move'}</span>
                    {/if}
                </li>
            {:else}
                <li class="text-gray">no activities</li>
            {/each}
        </ol>
    {/snippet}
    <MediaHistoryCard {title} source="anilist" score={row.rating} date={dates}
        repeat={isRepeat(row.status) ? data.kind === 'anime' ? 'rewatch' : 'reread' : undefined}
        review={row.review ?? undefined} activity={activities}
        progress={{ text: `${row.progress ?? '–'} ${adminMediaKinds[data.kind].unit} · ${row.status}`, color: progressColor(row.status), status: row.status }}>
        {#snippet actions()}<span class="text-meta text-gray">{role}</span>{/snippet}
    </MediaHistoryCard>
{/snippet}

<Body>
    <H1WithBreadCrumb icon={adminMediaKinds[data.kind].icon} items={[
        { label: 'admin', href: '/admin' },
        { label: 'media', href: '/admin/media' },
        { label: data.kind, href: data.listHref },
        { label: data.kind === 'books' ? 'edit review' : 'edit session' }
    ]}>{data.kind === 'books' ? 'edit review' : 'edit session'}</H1WithBreadCrumb>

    <h2 class="flex items-center gap-2">
        {#if data.kind !== 'books'}<SessionSource legacy={data.session.isLegacy} />{/if}
        {data.title}
    </h2>
    {#if form?.success}<p class="form-feedback text-green" role="status">{form.success}</p>{/if}
    <p class="subtitle mb-3">{mediaSessionDate(data.session)}</p>
    <form method="POST" action={`?/save&page=${data.page}`} class="surface-card flex max-w-xl flex-col gap-4 p-4">
        {#if data.kind !== 'books'}
            <div class="grid gap-3 sm:grid-cols-2">
                <FormSelect label="status" name="status" required
                    options={animangaSessionStatuses[data.kind].map((status) => ({ value: status, label: status }))}
                    value={form?.values?.status ?? data.session.status ?? ''} />
                <label class="form-label">score (out of 10)
                    <input class="form-field" name="rating" type="number" min="0" max="10" step="any"
                        value={form?.values?.rating ?? ((data.session.rating ?? -1) >= 0 ? data.session.rating : '')} />
                </label>
                <label class="form-label">{adminMediaKinds[data.kind].unit} completed
                    <input class="form-field" name="progress" type="number" min="0" max="1000000"
                        value={form?.values?.progress ?? ((data.session.progress ?? -1) >= 0 ? data.session.progress : '')} />
                </label>
            </div>
        {/if}
        <label class="form-label">review
            <textarea class="form-field" name="review" rows="8" value={form?.values?.review ?? data.session.review}></textarea>
        </label>
        {#if form?.message}<p class="form-feedback text-red" role="alert">{form.message}</p>{/if}
        <div class="flex gap-2">
            <button type="submit" class="button button-primary">save</button>
            <a href={data.listHref} class="button button-secondary">cancel</a>
        </div>
    </form>
    {#if data.kind !== 'books' && !data.session.isLegacy && others.length}
        <section class="surface-card mt-4 flex max-w-4xl flex-col gap-3 p-4" aria-labelledby="repair-history">
            <h4 id="repair-history" class="text-aqua">repair session history</h4>
            {#each ['merge', 'move'] as mode}
                {#if mode === 'merge' || current?.activities?.length}
                    <details class="group bg-bg1 ring-1 ring-inset ring-bg3" open={form?.selection?.mode === mode}>
                        <summary class="menu-item flex min-h-10 cursor-pointer list-none items-center justify-between gap-2 p-2 text-secondary font-semibold [&::-webkit-details-marker]:hidden">
                            {mode === 'merge' ? 'absorb another session' : 'move activities'}
                            <CaretDownIcon class="size-3 shrink-0 text-gray motion-safe:transition-transform group-open:rotate-180" aria-hidden="true" />
                        </summary>
                        <form method="POST" action={`?/operation&page=${data.page}`} class="flex flex-col gap-3 border-t border-bg3 p-3">
                            <input type="hidden" name="mode" value={mode} />
                            <FormSelect label={mode === 'merge' ? 'session to absorb' : 'destination session'}
                                name="otherId" {options} required placeholder="choose an AniList session"
                                value={form?.selection?.mode === mode ? String(form.selection.otherId) : ''} />
                            {#if mode === 'move'}
                                <fieldset>
                                    <legend class="mb-2 text-meta text-gray">activities to move</legend>
                                    <div class="grid gap-2">
                                        {#each current?.activities ?? [] as activity (activity.id)}
                                            <SettingsCheckbox name="activities" value={String(activity.id)}
                                                checked={form?.selection?.mode === 'move' && form.selection.activities.includes(activity.id)}
                                                label={`${formatCalendarDate(activity.date)} · ${activityText(activity, data.title)}`} />
                                        {/each}
                                    </div>
                                </fieldset>
                            {/if}
                            <button class="button button-secondary self-start">preview {mode}</button>
                        </form>
                    </details>
                {/if}
            {/each}
            {#if form?.preview && form.selection}
                {@const selection = form.selection}
                <div class="bg-bg1 p-3 ring-1 ring-inset ring-bg3">
                    <h4 class="mb-3 text-aqua">{selection.mode === 'move' ? 'move preview' : 'merge preview'}</h4>
                    <div class="grid gap-4 sm:grid-cols-2">
                        <div class="min-w-0">
                            <p class="mb-2 text-meta text-gray">before</p>
                            <ul class="grid gap-2">
                                {#each form.preview.before as row (row.id)}
                                    {@render previewCard(row, 'before', selection.mode, selection.activities)}
                                {/each}
                            </ul>
                        </div>
                        <div class="min-w-0">
                            <p class="mb-2 text-meta text-gray">after</p>
                            <ul class="grid gap-2">
                                {#each form.preview.before as row (row.id)}
                                    {@const after = form.preview.after.find((result) => result.id === row.id)}
                                    {#if after}
                                        {@render previewCard(after, 'after', selection.mode, selection.activities)}
                                    {:else}
                                        <li class="bg-bg2 p-2 text-meta text-gray ring-1 ring-inset ring-bg3">{label(row.id)} · absorbed</li>
                                    {/if}
                                {/each}
                            </ul>
                        </div>
                    </div>
                    <form method="POST" action={`?/operation&page=${data.page}`} class="mt-3 flex gap-2">
                        <input type="hidden" name="mode" value={form.selection.mode} />
                        <input type="hidden" name="otherId" value={form.selection.otherId} />
                        <input type="hidden" name="confirm" value={form.preview.confirm} />
                        {#each form.selection.activities as id}<input type="hidden" name="activities" value={id} />{/each}
                        <button class="button button-primary">confirm {form.selection.mode}</button>
                        <a href={`${page.url.pathname}?page=${data.page}`} class="button button-secondary">cancel</a>
                    </form>
                </div>
            {/if}
        </section>
    {/if}
</Body>
