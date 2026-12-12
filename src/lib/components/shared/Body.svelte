<script lang="ts">
    let { children, legacySurfaces = false }: { children?: any; legacySurfaces?: boolean } = $props();
</script>
<main data-legacy-surfaces={legacySurfaces ? "" : undefined} class="w-full mt-8 lg:px-4 px-0">
    {@render children()}
</main>