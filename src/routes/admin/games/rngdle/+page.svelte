<script lang="ts">
    import { DiceFiveIcon } from 'phosphor-svelte';
    import { enhance } from '$app/forms';
    import Body from '$lib/components/shared/Body.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import UserSelect from '$lib/components/shared/UserSelect.svelte';
    import RngdleRollList from '$lib/components/games/RngdleRollList.svelte';
    import type { ActionData, PageData } from './$types';

    let { data, form }: { data: PageData; form: ActionData } = $props();
    let importing = $state(false);
    function href(page: number) {
        return '?' + new URLSearchParams({ player: data.player?.id ?? '', page: String(page) });
    }
</script>

<Body>
    <H1WithBreadCrumb icon={DiceFiveIcon} items={[{ label: 'admin', href: '/admin' }, { label: 'games', href: '/admin/games' }, { label: 'rngdle' }]}>rngdle</H1WithBreadCrumb>
    {#if data.player}
        <section class="flex flex-col gap-4" aria-label="Manage RNGdle rolls">
            <div class="flex flex-wrap items-end gap-3">
                <form method="POST" action="?/select" class="flex flex-wrap items-end gap-2" use:enhance>
                    <UserSelect users={data.players} label="player" name="player" value={data.player.id} required />
                    <button class="button button-secondary">view rolls</button>
                </form>
                <form method="POST" action={`?/import&player=${encodeURIComponent(data.player.id)}`} use:enhance={() => {
                    importing = true;
                    return async ({ update }) => { try { await update(); } finally { importing = false; } };
                }}>
                    <input type="hidden" name="player" value={data.player.id} />
                    <button class="button button-primary" disabled={importing}>{importing ? 'importing…' : 'import rolls'}</button>
                </form>
            </div>
            <h2>{data.player.rngdle}’s rolls</h2>
            {#if form?.message}<p role={form.success ? 'status' : 'alert'} class={form.success ? 'text-green' : 'text-red'}>{form.message}</p>{/if}
            {#if data.unavailable}
                <p class="subtitle">rolls are temporarily unavailable.</p>
            {:else if data.rolls.length}
                <RngdleRollList rolls={data.rolls} />
            {:else}
                <p class="subtitle">no rolls imported yet.</p>
            {/if}
            {#if data.currentPage > 1 || data.hasNext}
                <nav class="flex justify-center gap-4 text-secondary" aria-label="Roll pages">
                    {#if data.currentPage > 1}<a class="internal-link" href={href(data.currentPage - 1)}>[previous]</a>{/if}
                    <span class="text-gray">page {data.currentPage}</span>
                    {#if data.hasNext}<a class="internal-link" href={href(data.currentPage + 1)}>[next]</a>{/if}
                </nav>
            {/if}
        </section>
    {:else}
        <p class="subtitle">No players have linked an RNGdle username yet.</p>
    {/if}
</Body>
