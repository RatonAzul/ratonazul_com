<script lang="ts">
    import { FilmStripIcon, TelevisionSimpleIcon } from 'phosphor-svelte';
    import AdminSectionCard from '$lib/components/admin/AdminSectionCard.svelte';
    import Body from '$lib/components/shared/Body.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import { adminMediaKinds } from '$lib/utils/admin-media';
    import { pageColors } from '$lib/utils/page-colors';
</script>

<Body>
    <H1WithBreadCrumb icon={TelevisionSimpleIcon} items={[
        { label: 'admin', href: '/admin' },
        { label: 'media' }
    ]}>media</H1WithBreadCrumb>
    <div class="grid gap-4 sm:grid-cols-2">
        <AdminSectionCard href="/admin/media/movies" title="movies" icon={FilmStripIcon}
            color={pageColors.media} description="import your Letterboxd reviews" />
        {#each Object.entries(adminMediaKinds) as [kind, section] (kind)}
            <AdminSectionCard href={`/admin/media/${kind}`} title={kind} icon={section.icon}
                color={pageColors.media} description="manage entries and progress" />
        {/each}
    </div>
</Body>
