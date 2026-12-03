<script lang="ts">
    import RecentMediaMiniCard from '$lib/components/media/generic/RecentMediaMiniCard.svelte';
    import MediaGroupHeading from "$lib/components/media/generic/MediaGroupHeading.svelte";

    let { recentlyReadBooks }: {
        recentlyReadBooks: RecentlyReadBook[];
    } = $props()
</script>

<div class="flex flex-col gap-2 w-full">
    <MediaGroupHeading title="recent reads" completed />
    <ul class="card-list" role="list">
        {#each recentlyReadBooks as book}
            <li>
                <RecentMediaMiniCard recentItem={{
                    title: book.title,
                    subtitle: book.authors[0] ?? '',
                    score: book.rating ?? null,
                    maxScore: 10,
                    image: book.coverImage,
                    finishDate: book.finishedAt,
                    dateVerb: 'Read'
                }} repeatLabel={book.isReread ? 'Reread' : undefined} />
            </li>
        {/each}
    </ul>
</div>
