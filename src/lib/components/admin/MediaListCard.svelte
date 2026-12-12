<script lang="ts">
    import { CaretDownIcon, RepeatIcon } from 'phosphor-svelte';
    import type { Component, Snippet } from 'svelte';

    let { title, subtitle, image, icon: Icon, open, label, grid, fields, actions, entries, empty, repeat }: {
        title: string; subtitle?: string; image?: string | null; icon: Component<{ class?: string }>;
        open: boolean; label: string; grid: string; fields: Snippet; actions: Snippet;
        entries?: Snippet; empty: string; repeat?: boolean;
    } = $props();
</script>

<li class="surface-card relative outline outline-1 -outline-offset-1 outline-bg3">
    <details class="group" {open}>
        <summary class="{grid} min-h-12 cursor-pointer list-none py-1 hover:bg-bg2 [&::-webkit-details-marker]:hidden" aria-label={label}>
            <span class="flex min-w-0 items-center gap-1 sm:gap-2">
                {#if image}
                    <img src={image} alt="" class="h-9 w-6 shrink-0 object-cover" loading="lazy" />
                {:else}
                    <span class="flex h-9 w-6 shrink-0 items-center justify-center bg-bg2 text-gray" aria-hidden="true">
                        <Icon class="size-4" />
                    </span>
                {/if}
                <span class="min-w-0">
                    <span class="flex items-center gap-1">
                        <span class="min-w-0 truncate compact-media-title font-semibold" {title}>{title}</span>
                        {#if repeat}<RepeatIcon class="size-3 shrink-0 text-green" aria-hidden="true" />{/if}
                        <CaretDownIcon class="size-3 shrink-0 text-gray motion-safe:transition-transform group-open:rotate-180" aria-hidden="true" />
                    </span>
                    {#if subtitle}<span class="block truncate compact-media-subtitle text-gray" title={subtitle}>{subtitle}</span>{/if}
                </span>
            </span>
            {@render fields()}
            <span aria-hidden="true"></span>
        </summary>
        {#if entries}
            <ul class="card-list border-t border-bg3 p-2">
                {@render entries()}
            </ul>
        {:else}
            <p class="subtitle border-t border-bg3 p-2">{empty}</p>
        {/if}
    </details>
    <div class="absolute right-2 top-1 flex gap-1">
        {@render actions()}
    </div>
</li>
