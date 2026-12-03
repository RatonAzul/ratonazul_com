<script lang="ts">
    import { enhance } from '$app/forms';
    import { ArrowsClockwiseIcon, CaretDownIcon, FilmStripIcon, PencilIcon, RepeatIcon, TrashIcon } from 'phosphor-svelte';
    import Score from '$lib/components/media/generic/Score.svelte';
    import Body from '$lib/components/shared/Body.svelte';
    import SectionSeparator from '$lib/components/shared/SectionSeparator.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import { formatCalendarDate } from '$lib/utils/shared/calendar';
    import type { SubmitFunction } from '@sveltejs/kit';
    import type { ActionData, PageData } from './$types';

    let { data, form }: { data: PageData; form: ActionData } = $props();
    let pending = $state(false);
    let syncing = $state(false);

    function confirmDelete(message: string): SubmitFunction {
        return ({ cancel, formData }) => {
            if (!confirm(message)) {
                cancel();
                return;
            }
            formData.set('confirmed', 'yes');
        };
    }
</script>

<Body>
    <H1WithBreadCrumb icon={FilmStripIcon} items={[
        { label: 'admin', href: '/admin' },
        { label: 'media', href: '/admin/media' },
        { label: 'movies' }
    ]}>movies</H1WithBreadCrumb>

    <form method="POST" action="?/import" enctype="multipart/form-data"
        class="surface-card flex flex-col gap-3 border-l-4 border-yellow p-3"
        use:enhance={() => {
            pending = true;
            return async ({ update, result }) => {
                try { await update({ reset: result.type === 'success' }); }
                finally { pending = false; }
            };
        }}>
        <label class="flex flex-col gap-1 text-secondary">
            Letterboxd reviews.csv
            <input type="file" name="csv" accept=".csv,text/csv" required
                class="max-w-full text-secondary file:mr-2 file:border-0 file:bg-bg3 file:px-3 file:py-2 file:text-fg0" />
        </label>
        <button type="submit" class="button button-accent self-start" disabled={pending || syncing}>
            {pending ? 'importing…' : 'import reviews'}
        </button>
        {#if form?.message}<p role="alert" class="form-feedback text-red">{form.message}</p>{/if}
        {#if form?.result}
            <p role="status" class="form-feedback text-green">
                {form.result.inserted} imported · {form.result.updated} updated · {form.result.unchanged} unchanged
            </p>
        {/if}
    </form>
    <form method="POST" action="?/sync" class="mt-3 flex flex-wrap items-center gap-3"
        use:enhance={() => {
            syncing = true;
            return async ({ update }) => {
                try { await update(); }
                finally { syncing = false; }
            };
        }}>
        <button type="submit" class="button button-secondary" disabled={syncing || pending}>
            <ArrowsClockwiseIcon class="size-4" aria-hidden="true" />
            {syncing ? 'syncing…' : 'sync RSS'}
        </button>
        {#if form?.syncError}<p class="form-feedback text-red" role="alert">{form.syncError}</p>{/if}
        {#if form?.syncResult}
            <p class="form-feedback text-green" role="status">
                {form.syncResult.inserted} added · {form.syncResult.updated} updated · {form.syncResult.unchanged} unchanged
            </p>
        {/if}
    </form>
    <SectionSeparator />
    <section class="flex flex-col gap-3" aria-labelledby="movie-list">
        <h2 id="movie-list">movie list</h2>
        {#if form?.deleteError}<p class="form-feedback text-red" role="alert">{form.deleteError}</p>{/if}
        {#if form?.reviewDeleted}<p class="form-feedback text-green" role="status">review deleted</p>{/if}
        {#if form?.deleted}<p class="form-feedback text-green" role="status">movie deleted</p>{/if}
        {#if !data.list}
            <p class="form-feedback text-red" role="alert">unable to load movies</p>
        {:else if !data.list.items.length}
            <p class="subtitle">no movies imported yet</p>
        {:else}
            <div class="grid grid-cols-[minmax(0,1fr)_5.25rem_6.5rem] gap-2 px-2 text-meta text-gray">
                <span>movie</span>
                <span class="text-center">date</span>
                <span class="text-right">actions</span>
            </div>
            <ul class="card-list">
                {#each data.list.items as { movie, reviews, latestReviewDate } (movie.id)}
                    <li class="surface-card relative">
                        <details class="group" open={data.openMovie === movie.id}>
                            <summary class="grid min-h-11 cursor-pointer list-none grid-cols-[minmax(0,1fr)_5.25rem_1rem] items-center gap-2 py-1 pl-2 pr-24 hover:bg-bg2 [&::-webkit-details-marker]:hidden"
                                aria-label={`Reviews for ${movie.title}`}>
                                <span class="flex min-w-0 items-center gap-2">
                                    {#if movie.image}
                                        <img src={movie.image} alt="" class="h-9 w-6 shrink-0 object-cover" loading="lazy" />
                                    {:else}
                                        <span class="flex h-9 w-6 shrink-0 items-center justify-center bg-bg2 text-gray" aria-hidden="true">
                                            <FilmStripIcon class="size-4" />
                                        </span>
                                    {/if}
                                    <span class="truncate text-secondary font-semibold" title={movie.title}>{movie.title}</span>
                                </span>
                                {#if latestReviewDate}
                                    <time datetime={latestReviewDate} class="text-center text-meta tabular-nums text-gray">{formatCalendarDate(latestReviewDate)}</time>
                                {:else}
                                    <span class="text-center text-meta text-gray">–</span>
                                {/if}
                                <CaretDownIcon class="size-4 shrink-0 text-gray motion-safe:transition-transform group-open:rotate-180" aria-hidden="true" />
                            </summary>
                            {#if reviews.length}
                                <ul class="card-list border-t border-bg3 p-2">
                                    {#each reviews as review (review.id)}
                                        <li class="bg-bg2 p-2 text-secondary">
                                            <div class="mb-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                                                {#if review.rating === null}
                                                    <span class="text-meta text-gray">unrated</span>
                                                {:else}
                                                    <div class="flex items-center gap-2">
                                                        <span aria-hidden="true"><Score score={review.rating * 2} maxScore={10} /></span>
                                                        <span class="text-meta tabular-nums text-green">{review.rating * 2}<span class="sr-only"> out of 10</span></span>
                                                    </div>
                                                {/if}
                                                {#if review.isRewatch}
                                                    <span class="inline-flex text-green" title="Rewatch">
                                                        <RepeatIcon class="size-4" aria-hidden="true" />
                                                        <span class="sr-only">Rewatch</span>
                                                    </span>
                                                {/if}
                                                <div class="ml-auto flex shrink-0 gap-2">
                                                    <a href={`/admin/media/movies/${movie.id}/reviews/${review.id}?page=${data.list.page}`}
                                                        class="action-icon size-8" aria-label="Edit review" title="edit review">
                                                        <PencilIcon size={15} aria-hidden="true" />
                                                    </a>
                                                    <form method="POST" action={`?/deleteReview&page=${data.list.page}&movie=${movie.id}`}
                                                        use:enhance={confirmDelete(`Delete this review of “${movie.title}” permanently?`)}>
                                                        <input type="hidden" name="id" value={movie.id} />
                                                        <input type="hidden" name="reviewId" value={review.id} />
                                                        <button type="submit" class="action-icon action-icon-danger size-8" aria-label="Delete review" title="delete review">
                                                            <TrashIcon size={15} aria-hidden="true" />
                                                        </button>
                                                    </form>
                                                </div>
                                            </div>
                                            <p class="break-words whitespace-pre-line">{review.preview}</p>
                                        </li>
                                    {/each}
                                </ul>
                            {:else}
                                <p class="subtitle border-t border-bg3 p-2">no reviews</p>
                            {/if}
                        </details>
                        <div class="absolute right-2 top-1.5 flex gap-2">
                            <a href={`/admin/media/movies/${movie.id}?page=${data.list.page}`}
                                class="action-icon size-8" aria-label={`Edit ${movie.title}`} title="edit">
                                <PencilIcon size={15} aria-hidden="true" />
                            </a>
                            <form method="POST" action={`?/delete&page=${data.list.page}`} use:enhance={confirmDelete(`Delete “${movie.title}” and its reviews permanently?`)}>
                                <input type="hidden" name="id" value={movie.id} />
                                <button type="submit" class="action-icon action-icon-danger size-8" aria-label={`Delete ${movie.title}`} title="delete">
                                    <TrashIcon size={15} aria-hidden="true" />
                                </button>
                            </form>
                        </div>
                    </li>
                {/each}
            </ul>
            {#if data.list.totalPages > 1}
                <nav aria-label="Movie pages" class="flex items-center justify-center gap-3 text-secondary">
                    {#if data.list.page > 1}
                        <a class="button button-secondary" href={`?page=${data.list.page - 1}`}>previous</a>
                    {/if}
                    <span>page {data.list.page} of {data.list.totalPages}</span>
                    {#if data.list.page < data.list.totalPages}
                        <a class="button button-secondary" href={`?page=${data.list.page + 1}`}>next</a>
                    {/if}
                </nav>
            {/if}
        {/if}
    </section>
</Body>
