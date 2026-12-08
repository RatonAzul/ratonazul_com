<script lang="ts">
    import Body from '$lib/components/shared/Body.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import { adminMediaKinds, mediaSessionDate } from '$lib/utils/admin-media';
    import type { ActionData, PageData } from './$types';

    let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<Body>
    <H1WithBreadCrumb icon={adminMediaKinds[data.kind].icon} items={[
        { label: 'admin', href: '/admin' },
        { label: 'media', href: '/admin/media' },
        { label: data.kind, href: data.listHref },
        { label: 'edit review' }
    ]}>edit review</H1WithBreadCrumb>

    <h2>{data.title}</h2>
    <p class="subtitle mb-3">{mediaSessionDate(data.session)}</p>
    <form method="POST" class="surface-card flex max-w-xl flex-col gap-4 p-4">
        <label class="form-label">review
            <textarea class="form-field" name="review" rows="8" value={form?.review ?? data.session.review}></textarea>
        </label>
        {#if form?.message}<p class="form-feedback text-red" role="alert">{form.message}</p>{/if}
        <div class="flex gap-2">
            <button type="submit" class="button button-primary">save</button>
            <a href={data.listHref} class="button button-secondary">cancel</a>
        </div>
    </form>
</Body>
