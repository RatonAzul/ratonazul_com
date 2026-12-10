<script lang="ts">
    import CurrentMediaMiniCard from "$lib/components/media/generic/CurrentMediaMiniCard.svelte";
    import {miniCardItemFromBasicManga} from "$lib/types/mediaTracker/generic.ts";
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
        <p class="surface-card grid min-h-42 w-full place-items-center text-body text-gray">no manga in progress</p>
    {/if}
</div>
