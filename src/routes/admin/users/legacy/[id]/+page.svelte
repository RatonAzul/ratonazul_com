<script lang="ts">
    import { UserIcon } from 'phosphor-svelte';
    import Body from '$lib/components/shared/Body.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import UserSelect from '$lib/components/shared/UserSelect.svelte';
    import type { ActionData, PageData } from './$types';

    let { data, form }: { data: PageData; form: ActionData } = $props();
    const matches = $derived(data.accounts.filter(account => account.emailMatch));
    const saved = $derived(data.accounts.find(account => account.id === data.legacy.linkedUserId));
    const suggested = $derived(matches.length === 1 ? matches[0].id : '__unlinked__');
</script>

<Body>
    <H1WithBreadCrumb icon={UserIcon} items={[
        { label: 'admin', href: '/admin' },
        { label: 'users', href: '/admin/users' },
        { label: 'legacy users', href: '/admin/users/legacy' },
        { label: data.legacy.username }
    ]}>{data.legacy.username}</H1WithBreadCrumb>
    <section class="flex flex-col gap-3" aria-labelledby="legacy-link">
        <h2 id="legacy-link">account link</h2>
        <div class="surface-card flex flex-col gap-3 border-l-4 border-blue p-3">
            <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-secondary">
                <dt class="text-gray">legacy ID</dt><dd>{data.legacy.id}</dd>
                <dt class="text-gray">email</dt><dd class="break-all">{data.legacy.email}</dd>
                <dt class="text-gray">linked to</dt>
                <dd>
                    {#if saved}
                        <a class="internal-link" href={`/admin/users/${encodeURIComponent(saved.id)}`}>{saved.username || saved.name}</a>
                    {:else}
                        unlinked
                    {/if}
                </dd>
                {#if data.legacy.linkUpdatedAt}
                    <dt class="text-gray">last changed</dt>
                    <dd><time datetime={data.legacy.linkUpdatedAt.toISOString()}>{data.legacy.linkUpdatedAt.toISOString().slice(0, 10)}</time></dd>
                {/if}
            </dl>
            <p class="subtitle">
                {#if matches.length === 1}
                    Suggested email match · {matches[0].username || matches[0].name}
                {:else if matches.length > 1}
                    {matches.length} current accounts match this email.
                {:else}
                    No current account matches this email.
                {/if}
            </p>
            <form method="POST" action="?/link" class="flex flex-col items-start gap-3">
                <input type="hidden" name="previous" value={data.legacy.linkedUserId ?? ''} />
                <UserSelect users={data.accounts} name="account" label="current account"
                    value={saved?.id ?? suggested} placeholder="choose an account"
                    extraOptions={[{ value: '__unlinked__', label: 'unlinked' }]} />
                <button type="submit" class="button button-accent">save link</button>
            </form>
            {#if form?.message}
                <p role={form.success ? 'status' : 'alert'} class="text-secondary {form.success ? 'text-green' : 'text-red'}">{form.message}</p>
            {/if}
        </div>
    </section>
</Body>
