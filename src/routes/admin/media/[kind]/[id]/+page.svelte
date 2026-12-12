<script lang="ts">
    import Body from '$lib/components/shared/Body.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import { adminMediaKinds } from '$lib/utils/admin-media';
    import type { ActionData, PageData } from './$types';

    let { data, form }: { data: PageData; form: ActionData } = $props();
    let section = $derived(adminMediaKinds[data.kind]);
</script>

<Body>
    <H1WithBreadCrumb icon={section.icon} items={[
        { label: 'admin', href: '/admin' },
        { label: 'media', href: '/admin/media' },
        { label: data.kind, href: data.listHref },
        { label: 'edit' }
    ]}>edit entry</H1WithBreadCrumb>

    <form method="POST" class="surface-card flex max-w-xl flex-col gap-4 p-4">
        {#if data.kind === 'books'}
        <label class="form-label">title
            <input class="form-field" name="title" maxlength="500" required value={form?.values?.title ?? data.item.title} />
        </label>
        <label class="form-label">{section.creator}
            <input class="form-field" name="creator" maxlength="500" value={form?.values?.creator ?? data.item.creator} />
        </label>
        <label class="form-label">image URL
            <input class="form-field" name="image" type="url" maxlength="2000" value={form?.values?.image ?? data.item.image} />
        </label>
        {:else}
            <div class="flex items-start gap-4">
                {#if data.item.image}<img class="w-16 shrink-0" alt="" src={data.item.image} />{/if}
                <div>
                    <h2>{data.item.title}</h2>
                    {#if data.item.creator}<p class="subtitle">{data.item.creator}</p>{/if}
                    <p class="subtitle">total {section.unit}: {data.item.total > 0 ? data.item.total : 'unknown'}</p>
                </div>
            </div>
        {/if}
        <div class="grid gap-3 sm:grid-cols-2">
            <label class="form-label">{section.unit} completed
                <input class="form-field" name="progress" type="number" min="0" max={data.kind !== 'books' && data.item.total > 0 ? data.item.total : 1000000} required={data.kind !== 'books'}
                    value={form?.values?.progress ?? (data.item.progress >= 0 ? data.item.progress : data.kind === 'books' ? '' : 0)} />
            </label>
            {#if data.kind === 'books'}
            <label class="form-label">total {section.unit}
                <input class="form-field" name="total" type="number" min="1" max="1000000"
                    value={form?.values?.total ?? (data.item.total > 0 ? data.item.total : '')} />
            </label>
            {:else}
                <label class="form-label">score (out of 10)
                    <input class="form-field" name="score" type="number" min="0" max="10" step="any" required
                        value={form?.values?.score ?? Math.max(0, data.item.score ?? 0)} />
                </label>
                <label class="form-label">repeats
                    <input class="form-field" name="repeat" type="number" min="0" max="1000000" required
                        value={form?.values?.repeat ?? Math.max(0, data.item.repeat ?? 0)} />
                </label>
            {/if}
        </div>
        {#if form?.message}<p class="form-feedback text-red" role="alert">{form.message}</p>{/if}
        <div class="flex gap-2">
            <button type="submit" class="button button-primary">save</button>
            <a href={data.listHref} class="button button-secondary">cancel</a>
        </div>
    </form>
</Body>
