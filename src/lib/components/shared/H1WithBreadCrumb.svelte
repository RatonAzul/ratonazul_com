<script lang="ts">
    import type { Component, Snippet } from 'svelte';
    import CustomH1 from './CustomH1.svelte';
    import Breadcrumbs, { type BreadcrumbItem } from './Breadcrumbs.svelte';

    let { children, items, icon }: { children: Snippet; items: BreadcrumbItem[]; icon: Component<{ class?: string }> } = $props();
</script>

<CustomH1 {icon} class={items.length > 1 ? 'mb-1!' : ''}>
    {@render children()}
</CustomH1>
<Breadcrumbs {items} label="Admin breadcrumb" />
