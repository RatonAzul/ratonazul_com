<script lang="ts">
    import { enhance } from '$app/forms';
    import { invalidate } from '$app/navigation';
    import { ArrowsClockwiseIcon, PencilIcon, TrashIcon } from 'phosphor-svelte';
    import MediaListCard from '$lib/components/admin/MediaListCard.svelte';
    import MediaHistoryCard from '$lib/components/admin/MediaHistoryCard.svelte';
    import CustomH2 from '$lib/components/shared/CustomH2.svelte';
    import SectionSeparator from '$lib/components/shared/SectionSeparator.svelte';
    import Body from '$lib/components/shared/Body.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import { formatCalendarDate } from '$lib/utils/shared/calendar';
    import { activityText, adminMediaKinds, isRepeat, mediaSessionDate, progressColor } from '$lib/utils/admin-media';
    import type { ActionData, PageData } from './$types';

    let { data, form }: { data: PageData; form: ActionData } = $props();
    let section = $derived(adminMediaKinds[data.kind]);
    let SectionIcon = $derived(section.icon);
    let requestingSync = $state(false);
    let importingLegacy = $state(false);
    let selectedCsv = $state<FileList>();
    let canImport = $derived(Boolean(selectedCsv?.length) && !importingLegacy);
    const animangaGrid = 'grid grid-cols-[minmax(0,1fr)_2.5rem_4.25rem_4rem_5.25rem] items-center gap-1 px-2 sm:grid-cols-[minmax(0,1fr)_4.25rem_5.25rem_8rem_5.5rem] sm:gap-2';

    const bookGrid = 'grid grid-cols-[minmax(0,1fr)_4.25rem_4rem_5.25rem] items-center gap-1 px-2 sm:grid-cols-[minmax(0,1fr)_5.25rem_8rem_5.5rem] sm:gap-2';

    function confirmDelete(message: string) {
        return ({ cancel, formData }: { cancel: () => void; formData: FormData }) => {
            if (!confirm(message)) return cancel();
            formData.set('confirmed', 'yes');
        };
    }

    let syncing = $derived(requestingSync || data.sync?.state === 'running');

    $effect(() => {
        if (data.sync?.state !== 'running') return;
        const timer = setTimeout(() => void invalidate('admin:media-library'), 3000);
        return () => clearTimeout(timer);
    });


    function scoreColor(score: number | null) {
        if (score === null) return 'text-gray';
        if (score >= 8) return 'text-green';
        if (score > 5) return 'text-yellow';
        return 'text-red';
    }

</script>

{#snippet mediaRowFields(date: string, progress: number, total: number, status: string)}
    {#if date}
        <time datetime={date} class="text-center text-meta tabular-nums text-gray">{formatCalendarDate(date)}</time>
    {:else}
        <span class="text-center text-meta text-gray">–</span>
    {/if}
    <span class="text-right text-meta tabular-nums {progressColor(status ?? '')}" title={status || undefined}>
        {#if progress != null && progress >= 0}{progress}{total > 0 ? `/${total}` : ''} {section.unit}{:else}–{/if}
        {#if status}<span class="sr-only">, {status}</span>{/if}
    </span>
{/snippet}

<Body>
    <H1WithBreadCrumb icon={section.icon} items={[
        { label: 'admin', href: '/admin' },
        { label: 'media', href: '/admin/media' },
        { label: data.kind }
    ]}>{data.kind}</H1WithBreadCrumb>

    {#if data.kind !== 'books'}<CustomH2 class="mb-3">import</CustomH2>{/if}

    <form method="POST" action={`?/sync${data.list ? `&page=${data.list.page}` : ''}`}
        class="mb-4 flex flex-wrap items-center gap-3"
        use:enhance={() => {
            requestingSync = true;
            return async ({ update }) => {
                try { await update(); }
                finally { requestingSync = false; }
            };
        }}>
        <button type="submit" class="button button-secondary" disabled={syncing}>
            <ArrowsClockwiseIcon class="size-4" aria-hidden="true" />
            {syncing ? 'syncing…' : data.kind === 'books' ? 'sync Hardcover' : 'sync AniList'}
        </button>
        {#if form?.syncError}
            <p class="form-feedback text-red" role="alert">{form.syncError}</p>
        {:else if data.sync?.state === 'running'}
            <p class="form-feedback text-gray" role="status">sync in progress</p>
        {:else if data.sync?.state === 'succeeded'}
            <p class="form-feedback text-green" role="status">sync complete</p>
        {:else if data.sync?.state === 'failed'}
            <p class="form-feedback text-red" role="alert">sync failed. try again shortly.</p>
        {/if}
    </form>

    {#if data.kind !== 'books'}
        <section class="surface-card flex flex-col gap-4 p-4" aria-labelledby="legacy-import-heading">
            <h4 id="legacy-import-heading" class="text-aqua">import legacy sessions</h4>
            <form method="POST" action={`?/importLegacy${data.list ? `&page=${data.list.page}` : ''}`}
                enctype="multipart/form-data" class="flex flex-col gap-3"
                use:enhance={() => {
                    importingLegacy = true;
                    return async ({ update }) => {
                        try { await update({ reset: false }); }
                        finally { importingLegacy = false; }
                    };
                }}>
                <input type="file" name="csv" aria-label="legacy CSV file" accept=".csv,text/csv" bind:files={selectedCsv}
                    class="max-w-full text-secondary file:mr-2 file:border-0 file:bg-bg3 file:px-3 file:py-2 file:text-fg0" required />
                <button type="submit" class="button self-start {canImport ? 'button-accent' : 'button-secondary'}" disabled={!canImport}>
                    {importingLegacy ? 'importing…' : 'import CSV'}
                </button>
            </form>
            {#if form?.importError}
                <p class="form-feedback mt-2 text-red" role="alert">{form.importError}</p>
            {:else if form?.importedLegacy}
                <p class="form-feedback mt-2 text-green" role="status">
                    {form.importedLegacy.inserted} imported · {form.importedLegacy.skipped} duplicates skipped
                </p>
            {/if}
        </section>
    {/if}

    {#if data.kind !== 'books'}
        <SectionSeparator />
        <CustomH2 class="mb-3">{data.kind} list</CustomH2>
    {/if}
    {#if form?.activityDeleted}<p class="form-feedback mb-3 text-green" role="status">activity removed</p>{/if}
    {#if data.sessionDeleted}<p class="form-feedback mb-3 text-green" role="status">session removed</p>{/if}
    {#if form?.message}<p class="form-feedback mb-3 text-red" role="alert">{form.message}</p>{/if}
    {#if form?.deleted}<p class="form-feedback mb-3 text-green" role="status">entry removed</p>{/if}
    {#if !data.list}
        <p class="form-feedback text-red" role="alert">unable to load {data.kind}</p>
    {:else if !data.list.items.length}
        <p class="subtitle">no entries yet</p>
    {:else}
        {@const grid = data.kind === 'books' ? bookGrid : animangaGrid}
        <div class="{grid} mb-2 text-meta text-gray">
            <span>title</span>
            {#if data.kind !== 'books'}<span class="text-center">score</span>{/if}
            <span class="text-center">date</span><span class="text-right">progress</span><span class="text-right">actions</span>
        </div>
        <ul class="card-list">
            {#each data.list.items as item (item.id)}
                {@const page = data.list.page}
                {@const href = `/admin/media/${data.kind}/${item.id}`}
                {#snippet history()}
                    {#each item.sessions as session, index (session.id)}
                        {@const dates = `${session.startedDate ? formatCalendarDate(session.startedDate) : '-'} – ${session.finishedDate ? formatCalendarDate(session.finishedDate) : '-'}`}
                        {@const repeat = isRepeat(session.status ?? '') || session.isReread
                            ? data.kind === 'anime' ? 'rewatch' : 'reread'
                            : undefined}
                        {#snippet activities()}
                            {#if session.activities?.length}
                                <details>
                                    <summary class="cursor-pointer text-meta text-gray hover:text-fg0">activities ({session.activities.length})</summary>
                                    <ul class="mt-2 grid gap-2 text-meta">
                                        {#each session.activities as activity (activity.id)}
                                            {@const date = formatCalendarDate(activity.date)}
                                            {@const label = activityText(activity, item.title)}
                                            <li class="flex items-center justify-between gap-2">
                                                <div class="flex min-w-0 flex-wrap gap-x-3">
                                                    <time datetime={activity.date} class="text-gray">{date}</time>
                                                    <span>{label}</span>
                                                </div>
                                                {#if data.kind !== 'books' && !session.isLegacy}
                                                    <form method="POST" action={`?/deleteActivity&page=${page}`} class="shrink-0"
                                                        use:enhance={confirmDelete(`Delete “${label}” (${date})? It will not be imported again from AniList.`)}>
                                                        <input type="hidden" name="id" value={item.id} />
                                                        <input type="hidden" name="sessionId" value={session.id} />
                                                        <input type="hidden" name="activityId" value={activity.id} />
                                                        <button type="submit" class="action-icon action-icon-danger"
                                                            aria-label={`Delete activity: ${label} (${date})`} title="delete activity">
                                                            <TrashIcon size={15} aria-hidden="true" />
                                                        </button>
                                                    </form>
                                                {/if}
                                            </li>
                                        {/each}
                                    </ul>
                                </details>
                            {/if}
                        {/snippet}
                        <MediaHistoryCard title={`session ${session.sessionNumber || item.sessions.length - index}`}
                            source={data.kind === 'books' ? undefined : session.isLegacy ? 'legacy' : 'anilist'}
                            score={session.rating} date={dates} {repeat} review={session.preview}
                            progress={session.progress != null && session.progress >= 0
                                ? { text: `${session.progress}${item.total > 0 ? `/${item.total}` : ''} ${section.unit}`, color: progressColor(session.status ?? ''), status: session.status }
                                : undefined}
                            activity={session.activities?.length ? activities : undefined}>
                            {#snippet actions()}
                                <a class="action-icon" href={`${href}/sessions/${session.id}?page=${page}`}
                                    aria-label={`Edit session for ${mediaSessionDate(session)}`} title="edit session">
                                    <PencilIcon size={15} aria-hidden="true" />
                                </a>
                                {#if data.kind !== 'books'}
                                    <form method="POST" action={`?/deleteSession&page=${page}`}
                                        use:enhance={confirmDelete(`Delete this session of “${item.title}” and its activities?`)}>
                                        <input type="hidden" name="id" value={item.id} />
                                        <input type="hidden" name="sessionId" value={session.id} />
                                        <button type="submit" class="action-icon action-icon-danger"
                                            aria-label={`Delete session for ${mediaSessionDate(session)}`} title="delete session">
                                            <TrashIcon size={15} aria-hidden="true" />
                                        </button>
                                    </form>
                                {/if}
                            {/snippet}
                        </MediaHistoryCard>
                    {/each}
                {/snippet}
                <MediaListCard title={item.title} subtitle={item.creator} image={item.image} icon={SectionIcon}
                    open={data.openEntry === item.id} label={`Sessions for ${item.title}`} {grid}
                    entries={item.sessions.length ? history : undefined} empty="no sessions" repeat={isRepeat(item.status)}>
                    {#snippet fields()}
                        {#if data.kind !== 'books'}
                            {@const mark = item.score != null && item.score > 0 ? Math.round(item.score * 100) / 100 : null}
                            <span class="text-center text-meta tabular-nums {scoreColor(mark)}">{mark ?? '-'}</span>
                        {/if}
                        {@render mediaRowFields(item.latestSessionDate, item.progress, item.total, item.status)}
                    {/snippet}
                    {#snippet actions()}
                        <a class="action-icon" href={`${href}?page=${page}`} aria-label={`Edit ${item.title}`} title="edit">
                            <PencilIcon size={15} aria-hidden="true" />
                        </a>
                        <form method="POST" action={`?/delete&page=${page}`}
                            use:enhance={confirmDelete(`Remove “${item.title}” from the media tracker?`)}>
                            <input type="hidden" name="id" value={item.id} />
                            <button type="submit" class="action-icon action-icon-danger" aria-label={`Delete ${item.title}`} title="delete">
                                <TrashIcon size={15} aria-hidden="true" />
                            </button>
                        </form>
                    {/snippet}
                </MediaListCard>
            {/each}
        </ul>
        {#if data.list.totalPages > 1}
            <nav aria-label="Media pages" class="mt-4 flex items-center justify-center gap-3 text-secondary">
                {#if data.list.page > 1}<a class="button button-secondary" href={`?page=${data.list.page - 1}`}>previous</a>{/if}
                <span>page {data.list.page} of {data.list.totalPages}</span>
                {#if data.list.page < data.list.totalPages}<a class="button button-secondary" href={`?page=${data.list.page + 1}`}>next</a>{/if}
            </nav>
        {/if}
    {/if}
</Body>
