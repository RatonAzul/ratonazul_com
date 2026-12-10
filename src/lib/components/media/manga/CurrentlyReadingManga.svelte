<script lang="ts">
    import CurrentMediaMiniCard from "$lib/components/media/generic/CurrentMediaMiniCard.svelte";
    import {miniCardItemFromBasicManga} from "$lib/types/mediaTracker/generic.ts";
    import EmptyCurrentMediaCard from "$lib/components/media/generic/EmptyCurrentMediaCard.svelte";
    import MediaGroupHeading from "$lib/components/media/generic/MediaGroupHeading.svelte";

    let { currentlyReadingManga }: {
        currentlyReadingManga: BasicManga[]
    } = $props()

</script>

<div class="flex flex-col gap-2 w-full">
    <MediaGroupHeading title="currently reading" />
    {#if currentlyReadingManga.length}
        <ul class="card-list" role="list">
            {#each currentlyReadingManga as manga}
                <li><CurrentMediaMiniCard currentItem={miniCardItemFromBasicManga(manga)} /></li>
            {/each}
        </ul>
    {:else}
        <EmptyCurrentMediaCard message="no manga in progress" />
    {/if}
</div>
