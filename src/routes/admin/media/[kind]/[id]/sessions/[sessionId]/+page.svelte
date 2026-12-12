<script lang="ts">
    import FormSelect from '$lib/components/shared/FormSelect.svelte';
    import Body from '$lib/components/shared/Body.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import { adminMediaKinds, animangaSessionStatuses, mediaSessionDate } from '$lib/utils/admin-media';
    import type { ActionData, PageData } from './$types';

    let { data, form }: { data: PageData; form: ActionData } = $props();
</script>

<Body>
    <H1WithBreadCrumb icon={adminMediaKinds[data.kind].icon} items={[
        { label: 'admin', href: '/admin' },
        { label: 'media', href: '/admin/media' },
        { label: data.kind, href: data.listHref },
        { label: data.kind === 'books' ? 'edit review' : 'edit session' }
    ]}>{data.kind === 'books' ? 'edit review' : 'edit session'}</H1WithBreadCrumb>

    <h2>{data.title}</h2>
    <p class="subtitle mb-3">{mediaSessionDate(data.session)}</p>
    <form method="POST" class="surface-card flex max-w-xl flex-col gap-4 p-4">
        {#if data.kind !== 'books'}
            <div class="grid gap-3 sm:grid-cols-2">
                <FormSelect label="status" name="status" required
                    options={animangaSessionStatuses[data.kind].map((status) => ({ value: status, label: status }))}
                    value={form?.values?.status ?? data.session.status ?? ''} />
                <label class="form-label">score (out of 10)
                    <input class="form-field" name="rating" type="number" min="0" max="10" step="any"
                        value={form?.values?.rating ?? ((data.session.rating ?? -1) >= 0 ? data.session.rating : '')} />
                </label>
                <label class="form-label">{adminMediaKinds[data.kind].unit} completed
                    <input class="form-field" name="progress" type="number" min="0" max="1000000"
                        value={form?.values?.progress ?? ((data.session.progress ?? -1) >= 0 ? data.session.progress : '')} />
                </label>
            </div>
        {/if}
        <label class="form-label">review
            <textarea class="form-field" name="review" rows="8" value={form?.values?.review ?? data.session.review}></textarea>
        </label>
        {#if form?.message}<p class="form-feedback text-red" role="alert">{form.message}</p>{/if}
        <div class="flex gap-2">
            <button type="submit" class="button button-primary">save</button>
            <a href={data.listHref} class="button button-secondary">cancel</a>
        </div>
    </form>
</Body>
