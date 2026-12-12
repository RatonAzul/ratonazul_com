<script lang="ts">
    import { mediaRatingColor, mediaRatingFill } from "$lib/utils/mediaTracker/rating";
    let { score, maxScore }: {
        score: number
        maxScore: number
    } = $props()
    let fill = $derived(mediaRatingFill[mediaRatingColor(score, maxScore)]);

    let displayMaxScore = $derived(maxScore === 100 ? 10 : maxScore)
    let displayScore = $derived(score * displayMaxScore / maxScore)
</script>

<div class="flex gap-1 justify-center items-center">
    {#each Array(displayMaxScore) as _, i}
        {@const filled = displayScore - i}

        <div class="lg:size-3 size-2 relative overflow-hidden bg-gray">
            {#if filled >= 1}
                <div class="absolute inset-0 {fill}"></div>
            {:else if filled > 0}
                <div
                        class="absolute top-0 bottom-0 left-0 {fill}"
                        style={`width: ${Math.min(filled, 1) * 100}%`}
                ></div>
            {/if}
        </div>
    {/each}
</div>