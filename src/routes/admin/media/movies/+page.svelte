<script lang="ts">
    import { enhance } from '$app/forms';
    import { ArrowsClockwiseIcon, FilmStripIcon, PencilIcon, TrashIcon } from 'phosphor-svelte';
    import MediaListCard from '$lib/components/admin/MediaListCard.svelte';
    import MediaHistoryCard from '$lib/components/admin/MediaHistoryCard.svelte';
    import Body from '$lib/components/shared/Body.svelte';
    import SectionSeparator from '$lib/components/shared/SectionSeparator.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import { formatCalendarDate } from '$lib/utils/shared/calendar';
    import type { SubmitFunction } from '@sveltejs/kit';
    import type { ActionData, PageData } from './$types';

    let { data, form }: { data: PageData; form: ActionData } = $props();
    let pending = $state(false);
    let syncing = $state(false);
    const grid = 'grid grid-cols-[minmax(0,1fr)_4.25rem_5.25rem] items-center gap-1 px-2 sm:grid-cols-[minmax(0,1fr)_5.25rem_5.5rem] sm:gap-2';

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
        class="surface-card flex flex-col gap-3 p-3"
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
            <div class="{grid} text-meta text-gray">
                <span>movie</span>
                <span class="text-center">date</span>
                <span class="text-right">actions</span>
            </div>
            <ul class="card-list">
                {#each data.list.items as { movie, reviews, latestReviewDate } (movie.id)}
                    {@const page = data.list.page}
                    {#snippet history()}
                        {#each reviews as review (review.id)}
                            <MediaHistoryCard score={review.rating == null ? null : review.rating * 2}
                                date={review.watchedDate ? formatCalendarDate(review.watchedDate) : '-'}
                                repeat={review.isRewatch ? 'rewatch' : undefined} review={review.preview}>
                                {#snippet actions()}
                                    <a href={`/admin/media/movies/${movie.id}/reviews/${review.id}?page=${page}`}
                                        class="action-icon" aria-label="Edit review" title="edit review">
                                        <PencilIcon size={15} aria-hidden="true" />
                                    </a>
                                    <form method="POST" action={`?/deleteReview&page=${page}&movie=${movie.id}`}
                                        use:enhance={confirmDelete(`Delete this review of “${movie.title}” permanently?`)}>
                                        <input type="hidden" name="id" value={movie.id} />
                                        <input type="hidden" name="reviewId" value={review.id} />
                                        <button type="submit" class="action-icon action-icon-danger" aria-label="Delete review" title="delete review">
                                            <TrashIcon size={15} aria-hidden="true" />
                                        </button>
                                    </form>
                                {/snippet}
                            </MediaHistoryCard>
                        {/each}
                    {/snippet}
                    <MediaListCard title={movie.title} image={movie.image} icon={FilmStripIcon} {grid}
                        open={data.openMovie === movie.id} label={`Reviews for ${movie.title}`}
                        entries={reviews.length ? history : undefined} empty="no reviews">
                        {#snippet fields()}
                            {#if latestReviewDate}
                                <time datetime={latestReviewDate} class="text-center text-meta tabular-nums text-gray">{formatCalendarDate(latestReviewDate)}</time>
                            {:else}
                                <span class="text-center text-meta text-gray">–</span>
                            {/if}
                        {/snippet}
                        {#snippet actions()}
                            <a href={`/admin/media/movies/${movie.id}?page=${page}`} class="action-icon" aria-label={`Edit ${movie.title}`} title="edit">
                                <PencilIcon size={15} aria-hidden="true" />
                            </a>
                            <form method="POST" action={`?/delete&page=${page}`} use:enhance={confirmDelete(`Delete “${movie.title}” and its reviews permanently?`)}>
                                <input type="hidden" name="id" value={movie.id} />
                                <button type="submit" class="action-icon action-icon-danger" aria-label={`Delete ${movie.title}`} title="delete">
                                    <TrashIcon size={15} aria-hidden="true" />
                                </button>
                            </form>
                        {/snippet}
                    </MediaListCard>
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
