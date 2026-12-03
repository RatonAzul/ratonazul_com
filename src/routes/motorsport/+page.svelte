<script lang="ts">
    import { TireIcon } from 'phosphor-svelte';
    import Body from "$lib/components/shared/Body.svelte";
    import CustomH1 from "$lib/components/shared/CustomH1.svelte";
</script>

<Body>
    <CustomH1 icon={TireIcon}>motorsport</CustomH1>
    <a class="card-link border-purple" href="/pick-the-grid">
        <span class="text-purple text-body font-semibold">pick the grid</span>
        <span class="subtitle">predict race results and follow the season standings</span>
    </a>
</Body>
