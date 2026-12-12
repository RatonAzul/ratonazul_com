<script lang="ts">
    let { legacy = false }: { legacy?: boolean } = $props();
</script>

<span role="img" aria-label={legacy ? 'ratonazul.dev CSV' : 'AniList'}
    title={legacy ? 'ratonazul.dev CSV' : 'AniList'}
    class={`inline-grid size-5 shrink-0 place-items-center text-xs font-bold ${legacy ? 'bg-gray text-bg0' : 'bg-blue text-bg0'}`}>
    {legacy ? 'r' : 'A'}
</span>
