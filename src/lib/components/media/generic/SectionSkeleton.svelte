<script lang="ts">
    import MediaGroupHeading from "$lib/components/media/generic/MediaGroupHeading.svelte";

    let {titleInProgress, titleCompleted}: {
        titleInProgress: string,
        titleCompleted: string
    } = $props()
</script>

<div class="flex flex-col gap-8 w-full">
    <div class="flex flex-col gap-2 w-full">
        <MediaGroupHeading title={titleInProgress} />
        <div class="surface-card h-42 w-full animate-pulse"></div>
    </div>
    <div class="flex flex-col gap-2 w-full">
        <MediaGroupHeading title={titleCompleted} completed />
        {#each Array(3) as _, i}
            <div class="surface-card h-20 w-full"></div>
        {/each}
    </div>
</div>
