<script lang="ts">
    import RecentMediaMiniCard from "$lib/components/media/generic/RecentMediaMiniCard.svelte";
    import {miniCardItemFromBasicAnime} from "$lib/types/mediaTracker/generic.ts";
    import {getRecentlyWatchedListSize} from "$lib/utils/mediaTracker/utils.ts";
    import MediaGroupHeading from "$lib/components/media/generic/MediaGroupHeading.svelte";

    let { recentlyWatchedAnime, currentlyWatchingSize }: {
        recentlyWatchedAnime: BasicAnime[],
        currentlyWatchingSize: number,
    } = $props()

    let listSize = $derived(getRecentlyWatchedListSize(currentlyWatchingSize))
</script>

<div class="flex flex-col gap-2 w-full">
    <MediaGroupHeading title="recently watched" completed />
    <ul class="card-list" role="list">
        {#each recentlyWatchedAnime.slice(0, listSize) as anime}
            <li><RecentMediaMiniCard recentItem={miniCardItemFromBasicAnime(anime)} repeatLabel={anime.status === 'rewatched' ? 'Rewatch' : undefined} /></li>
        {/each}
    </ul>
</div>
