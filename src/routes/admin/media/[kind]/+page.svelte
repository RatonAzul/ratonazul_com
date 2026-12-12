<script lang="ts">
    import { enhance } from '$app/forms';
    import { invalidate } from '$app/navigation';
    import { ArrowsClockwiseIcon, CaretDownIcon, PencilIcon, TrashIcon } from 'phosphor-svelte';
    import Body from '$lib/components/shared/Body.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import { formatCalendarDate } from '$lib/utils/shared/calendar';
    import { adminMediaKinds, mediaSessionDate } from '$lib/utils/admin-media';
    import type { ActionData, PageData } from './$types';

    let { data, form }: { data: PageData; form: ActionData } = $props();
    let section = $derived(adminMediaKinds[data.kind]);
    let SectionIcon = $derived(section.icon);
    let requestingSync = $state(false);
    let importingLegacy = $state(false);
    let syncing = $derived(requestingSync || data.sync?.state === 'running');

    $effect(() => {
        if (data.sync?.state !== 'running') return;
        const timer = setTimeout(() => void invalidate('admin:media-library'), 3000);
        return () => clearTimeout(timer);
    });

    function progressColor(status: string) {
        switch (status) {
            case 'reading':
            case 'rereading':
            case 'watching':
            case 'rewatching':
                return 'text-yellow';
            case 'completed':
            case 'reread':
            case 'rewatched':
                return 'text-green';
            case 'dropped':
                return 'text-red';
            default:
                return 'text-gray';
        }
    }
</script>

<Body>
    <H1WithBreadCrumb icon={section.icon} items={[
        { label: 'admin', href: '/admin' },
        { label: 'media', href: '/admin/media' },
        { label: data.kind }
    ]}>{data.kind}</H1WithBreadCrumb>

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
        <section class="surface-card mb-4 p-3" aria-labelledby="legacy-import-heading">
            <h2 id="legacy-import-heading" class="form-label">import legacy sessions</h2>
            <form method="POST" action={`?/importLegacy${data.list ? `&page=${data.list.page}` : ''}`}
                enctype="multipart/form-data" class="mt-2 flex flex-wrap items-end gap-3"
                use:enhance={() => {
                    importingLegacy = true;
                    return async ({ update }) => {
                        try { await update({ reset: false }); }
                        finally { importingLegacy = false; }
                    };
                }}>
                <label class="form-label flex min-w-0 flex-col gap-1">
                    legacy {data.kind} CSV
                    <input type="file" name="csv" accept=".csv,text/csv" class="form-field max-w-full" required />
                </label>
                <button type="submit" class="button button-secondary" disabled={importingLegacy}>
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

    {#if form?.message}<p class="form-feedback mb-3 text-red" role="alert">{form.message}</p>{/if}
    {#if form?.deleted}<p class="form-feedback mb-3 text-green" role="status">entry removed</p>{/if}
    {#if !data.list}
        <p class="form-feedback text-red" role="alert">unable to load {data.kind}</p>
    {:else if !data.list.items.length}
        <p class="subtitle">no entries yet</p>
    {:else}
        <div class="mb-2 grid grid-cols-[minmax(0,1fr)_4.5rem_5.5rem_4.5rem] gap-2 px-2 text-meta text-gray sm:grid-cols-[minmax(0,1fr)_5.25rem_9rem_4.5rem]">
            <span>title</span><span class="text-center">date</span><span class="text-right">progress</span><span class="text-right">actions</span>
        </div>
        <ul class="card-list">
            {#each data.list.items as item (item.id)}
                <li class="surface-card relative">
                    <details class="group" open={data.openEntry === item.id}>
                        <summary class="grid min-h-11 cursor-pointer list-none grid-cols-[minmax(0,1fr)_4.5rem_5.5rem] items-center gap-2 py-1 pl-2 pr-[5.5rem] hover:bg-bg2 sm:grid-cols-[minmax(0,1fr)_5.25rem_9rem] [&::-webkit-details-marker]:hidden"
                            aria-label={`Sessions for ${item.title}`}>
                            <span class="flex min-w-0 items-center gap-2">
                                {#if item.image}
                                    <img src={item.image} alt="" class="h-9 w-6 shrink-0 object-cover" loading="lazy" />
                                {:else}
                                    <span class="flex h-9 w-6 shrink-0 items-center justify-center bg-bg2 text-gray" aria-hidden="true">
                                        <SectionIcon class="size-4" />
                                    </span>
                                {/if}
                                <span class="min-w-0">
                                    <span class="block truncate text-secondary font-semibold" title={item.title}>{item.title}</span>
                                    {#if item.creator}<span class="block truncate text-meta text-gray" title={item.creator}>{item.creator}</span>{/if}
                                </span>
                            </span>
                            {#if item.latestSessionDate}
                                <time datetime={item.latestSessionDate} class="text-center text-meta tabular-nums text-gray">{formatCalendarDate(item.latestSessionDate)}</time>
                            {:else}
                                <span class="text-center text-meta text-gray">–</span>
                            {/if}
                            <span class="flex justify-end gap-2 items-center text-right text-meta tabular-nums text-gray">
                                <span class={progressColor(item.status)} title={item.status || undefined}>
                                    {#if item.progress >= 0}{item.progress}{item.total > 0 ? `/${item.total}` : ''} {section.unit}
                                    {:else}–{/if}
                                    {#if item.status}<span class="sr-only">, {item.status}</span>{/if}
                                </span>
                                <CaretDownIcon class="size-4 shrink-0 motion-safe:transition-transform group-open:rotate-180" aria-hidden="true" />
                            </span>
                        </summary>
                        {#if item.sessions.length}
                            <ul class="card-list border-t border-bg3 p-2">
                                {#each item.sessions as session (session.id)}
                                    <li class="bg-bg2 p-2 text-secondary">
                                        <div class="mb-1 flex items-center justify-between gap-2">
                                            <span class="text-meta text-gray">{mediaSessionDate(session)}</span>
                                            <a class="action-icon size-8"
                                                href={`/admin/media/${data.kind}/${item.id}/sessions/${session.id}?page=${data.list.page}`}
                                                aria-label={`Edit review for ${mediaSessionDate(session)}`} title="edit review">
                                                <PencilIcon size={15} aria-hidden="true" />
                                            </a>
                                        </div>
                                        {#if session.preview}
                                            <p class="break-words whitespace-pre-line">{session.preview}</p>
                                        {:else}
                                            <p class="text-meta text-gray">no review</p>
                                        {/if}
                                    </li>
                                {/each}
                            </ul>
                        {:else}
                            <p class="subtitle border-t border-bg3 p-2">no sessions</p>
                        {/if}
                    </details>
                    <div class="absolute right-2 top-1.5 flex gap-2">
                        <a class="action-icon size-8" href={`/admin/media/${data.kind}/${item.id}?page=${data.list.page}`}
                            aria-label={`Edit ${item.title}`} title="edit">
                            <PencilIcon size={15} aria-hidden="true" />
                        </a>
                        <form method="POST" action={`?/delete&page=${data.list.page}`} use:enhance={({ cancel, formData }) => {
                            if (!confirm(`Remove “${item.title}” from the media tracker?`)) {
                                cancel();
                                return;
                            }
                            formData.set('confirmed', 'yes');
                        }}>
                            <input type="hidden" name="id" value={item.id} />
                            <button type="submit" class="action-icon action-icon-danger size-8" aria-label={`Delete ${item.title}`} title="delete">
                                <TrashIcon size={15} aria-hidden="true" />
                            </button>
                        </form>
                    </div>
                </li>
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
