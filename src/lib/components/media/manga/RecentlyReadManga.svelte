<script lang="ts">
    import RecentMediaMiniCard from "$lib/components/media/generic/RecentMediaMiniCard.svelte";
    import {miniCardItemFromBasicManga} from "$lib/types/mediaTracker/generic";
    import {getRecentlyWatchedListSize} from "$lib/utils/mediaTracker/utils";
    import MediaGroupHeading from "$lib/components/media/generic/MediaGroupHeading.svelte";

    let { recentlyReadManga, currentlyReadingListSize }: {
        recentlyReadManga: BasicManga[],
        currentlyReadingListSize: number
    } = $props()

    let listSize = $derived(getRecentlyWatchedListSize(currentlyReadingListSize))

</script>

<div class="flex flex-col gap-2 w-full">
    <MediaGroupHeading title="recent reads" completed />
    <ul class="card-list" role="list">
        {#each recentlyReadManga.slice(0, listSize) as manga}
            <li><RecentMediaMiniCard recentItem={miniCardItemFromBasicManga(manga)} repeatLabel={manga.status === 'reread' ? 'Reread' : undefined} /></li>
        {/each}
    </ul>
</div>
