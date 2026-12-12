<script lang="ts">
    import { mediaRatingColor, mediaRatingText } from "$lib/utils/mediaTracker/rating";
    import { FilmStripIcon, RepeatIcon } from 'phosphor-svelte';
    import {formatExactDate, getShortTimeFromNow, getTimeFromNow} from "$lib/utils/shared/dates";
    import Score from "$lib/components/media/generic/Score.svelte";
    import type {MediaMiniCardItem} from "$lib/types/mediaTracker/generic";

    let { recentItem, repeatLabel }: {
        recentItem: Pick<MediaMiniCardItem, 'title' | 'subtitle' | 'maxScore' | 'dateVerb' | 'image'>
            & { score: number | null; finishDate?: string };
        repeatLabel?: string;
    } = $props();
</script>


<div class="surface-card flex min-h-20 w-full">
    {#if recentItem.image}
        <img src={recentItem.image} class="h-20 w-14 shrink-0 object-cover" alt={recentItem.title}>
    {:else}
        <div class="flex h-20 w-14 shrink-0 items-center justify-center bg-bg2 text-gray" aria-hidden="true">
            <FilmStripIcon class="size-5" />
        </div>
    {/if}
    <div class="flex min-w-0 flex-1 flex-col px-3 pt-2 pb-1 text-secondary">
        <div>
            <div class="flex items-center justify-between gap-2">
                <h4 class="compact-media-title" title={recentItem.title}>
                    {recentItem.title}
                </h4>
                {#if repeatLabel}
                    <span class="inline-flex shrink-0 text-gray" title={repeatLabel}>
                        <RepeatIcon class="size-4" aria-hidden="true" />
                        <span class="sr-only">{repeatLabel}</span>
                    </span>
                {/if}
            </div>
            {#if recentItem.subtitle}<p class="compact-media-subtitle">{recentItem.subtitle}</p>{/if}
        </div>

        <div class="mt-auto flex w-full items-center gap-2">
            {#if recentItem.score !== null}
                <Score score={recentItem.score} maxScore={recentItem.maxScore} />
            {/if}
            <p class="{mediaRatingText[mediaRatingColor(recentItem.score, recentItem.maxScore)]} text-meta flex justify-between w-full">
                {recentItem.score && recentItem.score > 0 ? recentItem.score : "–"}
                {#if recentItem.finishDate}
                    <span class="ml-auto text-gray lg:hidden inline">
                        <span title={formatExactDate(recentItem.finishDate)}>{recentItem.dateVerb} {getShortTimeFromNow(recentItem.finishDate)} ago</span>
                    </span>
                    <span class="ml-auto text-gray lg:inline hidden">
                        <span title={formatExactDate(recentItem.finishDate)}>{recentItem.dateVerb} {getTimeFromNow(recentItem.finishDate)}</span>
                    </span>
                {/if}
            </p>
        </div>
    </div>
</div>

