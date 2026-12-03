<script lang="ts">
    import MediaGroupHeading from '$lib/components/media/generic/MediaGroupHeading.svelte';
    import RecentMediaMiniCard from '$lib/components/media/generic/RecentMediaMiniCard.svelte';
    import { createRecentlyWatchedMoviesQuery } from '$lib/queries/mediaTracker/movies';

    const recent = createRecentlyWatchedMoviesQuery();
</script>

<section class="flex flex-col gap-2">
    <MediaGroupHeading title="recently watched" completed />
    {#if recent.data?.length}
        <ul class="card-list">
            {#each recent.data as { movie, review } (review.id)}
                <li>
                    <RecentMediaMiniCard recentItem={{
                        title: movie.title,
                        subtitle: movie.year === null ? '' : String(movie.year),
                        score: review.rating === null ? null : review.rating * 2,
                        maxScore: 10,
                        image: movie.image ?? '',
                        finishDate: review.watchedDate ?? review.publicationDay ?? undefined,
                        dateVerb: review.watchedDate ? 'Seen' : 'Reviewed'
                    }} repeatLabel={review.isRewatch ? 'Rewatch' : undefined} />
                </li>
            {/each}
        </ul>
    {:else if recent.isError}
        <p class="subtitle" role="status">unable to load movie reviews</p>
    {:else if recent.isPending}
        <div class="surface-card h-20 w-full animate-pulse" aria-label="Loading movies" role="status"></div>
    {:else}
        <p class="subtitle">no movie reviews yet</p>
    {/if}
</section>
