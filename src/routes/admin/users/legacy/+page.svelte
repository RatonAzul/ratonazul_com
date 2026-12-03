<script lang="ts">
    import LegacyCsvImport from '$lib/components/admin/LegacyCsvImport.svelte';
    import { UsersIcon } from 'phosphor-svelte';
    import Body from '$lib/components/shared/Body.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import SectionSeparator from '$lib/components/shared/SectionSeparator.svelte';
    import type { ActionData, PageData } from './$types';

    let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<Body>
    <H1WithBreadCrumb icon={UsersIcon} items={[{ label: 'admin', href: '/admin' }, { label: 'users', href: '/admin/users' }, { label: 'legacy users' }]}>
        legacy users
    </H1WithBreadCrumb>
    <section class="flex flex-col gap-3" aria-labelledby="legacy-import">
        <h2 id="legacy-import">import users</h2>
        <LegacyCsvImport columns="CSV with id, username, and email columns" importLabel="import users" feedback={form} />
    </section>
    <SectionSeparator />
    <section class="flex flex-col gap-3" aria-labelledby="legacy-list">
        <h2 id="legacy-list">legacy users <span class="text-secondary text-gray">({data.users.length})</span></h2>
        <ul class="surface-list" role="list">
            {#each data.users as legacy (legacy.id)}
                <li class="border-l-4 {legacy.linkedName !== null ? 'border-blue' : 'border-gray'}">
                    <a href={`/admin/users/legacy/${legacy.id}`} class="list-row flex-wrap gap-3 hover:bg-bg2">
                        <UsersIcon class="size-5 shrink-0 text-blue" aria-hidden="true" />
                        <div class="min-w-0 flex-1">
                            <p class="truncate text-card-title">{legacy.username}</p>
                            <p class="subtitle truncate">#{legacy.id} · {legacy.email}</p>
                        </div>
                        <span class="text-secondary {legacy.linkedName !== null ? 'text-blue' : 'text-gray'}">
                            {legacy.linkedName !== null ? `linked to ${legacy.linkedUsername || legacy.linkedName}` : 'unlinked'}
                        </span>
                    </a>
                </li>
            {:else}
                <li class="list-row text-gray">No legacy users imported yet.</li>
            {/each}
        </ul>
    </section>
</Body>
