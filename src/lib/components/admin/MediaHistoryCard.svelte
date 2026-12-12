<script lang="ts">
    import { RepeatIcon } from 'phosphor-svelte';
    import SessionSource from './SessionSource.svelte';
    import Score from '$lib/components/media/generic/Score.svelte';
    import type { Snippet } from 'svelte';

    let { title, source, score, date, repeat, review, actions, activity, progress }: {
        title?: string; source?: 'anilist' | 'legacy'; score?: number | null; date: string; repeat?: 'rewatch' | 'reread';
        review?: string; progress?: { text: string; color: string; status?: string }; actions?: Snippet; activity?: Snippet;
    } = $props();

    let rating = $derived(score != null && score > 0 ? Math.round(score * 100) / 100 : null);
</script>

<li class="bg-bg2 ring-1 ring-inset ring-bg3 text-secondary">
    <div class="flex items-start justify-between gap-2 p-2">
        <div class="min-w-0 space-y-1">
            {#if title}
                <p class="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span class="inline-flex min-w-0 items-center gap-2">
                        {#if source}<SessionSource legacy={source === 'legacy'} />{/if}
                        <span class="compact-media-title font-semibold">{title}</span>
                    </span>
                    {#if progress}<span class="text-meta tabular-nums {progress.color}" title={progress.status}>{progress.text}</span>{/if}
                </p>
            {/if}
            <div class="flex items-center gap-2">
                <span aria-hidden="true"><Score score={rating ?? 0} maxScore={10} /></span>
                {#if rating !== null}
                    <span class="text-meta tabular-nums text-green">{rating}<span class="sr-only"> out of 10</span></span>
                {:else}
                    <span class="text-meta text-gray" aria-label="unrated">-</span>
                {/if}
            </div>
            <p class="flex flex-wrap items-center gap-2 compact-media-subtitle text-gray">
                <span>{date}</span>
                {#if repeat}
                    <span class="inline-flex text-green" title={repeat}>
                        <RepeatIcon class="size-4" aria-hidden="true" /><span class="sr-only">{repeat}</span>
                    </span>
                {/if}
            </p>
        </div>
        {#if actions}<div class="flex shrink-0 gap-1">{@render actions()}</div>{/if}
    </div>
    <div class="border-t border-bg3 p-2">
        {#if review}<p class="break-words whitespace-pre-line">{review}</p>
        {:else}<p class="text-meta text-gray">no review</p>{/if}
    </div>
    {#if activity}
        <div class="border-t border-bg3 p-2">{@render activity()}</div>
    {/if}
</li>
