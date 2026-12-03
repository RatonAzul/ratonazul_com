<script lang="ts">
    import type { Component, Snippet } from 'svelte';
    import FilledSectionIcon from './FilledSectionIcon.svelte';

    let { children, icon, class: className = '' }: { children: Snippet; icon?: Component<{ class?: string }>; class?: string } = $props();
</script>
<h1 class="mb-6 {icon ? 'flex items-center gap-2' : ''} {className}">
    {#if icon}<FilledSectionIcon {icon} color="blue" />{/if}
    {@render children()}
</h1>
