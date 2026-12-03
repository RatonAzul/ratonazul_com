<script lang="ts">
    import { enhance } from '$app/forms';
    import { UsersIcon } from 'phosphor-svelte';
    import Body from '$lib/components/shared/Body.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import UserSelect from '$lib/components/shared/UserSelect.svelte';
    import type { ActionData, PageData } from './$types';

    let { data, form }: { data: PageData; form: ActionData } = $props();
    let pending = $state(false);
</script>

<Body>
    <H1WithBreadCrumb icon={UsersIcon} items={[
        { label: 'admin', href: '/admin' },
        { label: 'games', href: '/admin/games' },
        { label: 'calendar players' }
    ]}>calendar players</H1WithBreadCrumb>

    <p class="subtitle mb-3">Automatic game events compare only these two players.</p>
    <form method="POST" class="surface-card flex flex-wrap items-end gap-3 p-4" use:enhance={() => {
        pending = true;
        return async ({ update }) => {
            try {
                await update({ reset: false });
            } finally {
                pending = false;
            }
        };
    }}>
        <UserSelect users={data.players} name="first" label="player 1" value={data.pair?.firstUserId ?? ''} required />
        <UserSelect users={data.players} name="second" label="player 2" value={data.pair?.secondUserId ?? ''} required />
        <button type="submit" class="button button-primary" disabled={pending}>save</button>
    </form>
    {#if form?.message}
        <p class="form-feedback mt-3 {form.success ? 'text-green' : 'text-red'}" role={form.success ? 'status' : 'alert'}>{form.message}</p>
    {/if}
</Body>
