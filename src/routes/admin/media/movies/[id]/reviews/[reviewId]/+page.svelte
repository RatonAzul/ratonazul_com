<script lang="ts">
    import { FilmStripIcon } from 'phosphor-svelte';
    import Body from '$lib/components/shared/Body.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import type { ActionData, PageData } from './$types';

    let { data, form }: { data: PageData; form: ActionData } = $props();
    let review = $derived(form?.values ?? data.review);
</script>

<Body>
    <H1WithBreadCrumb icon={FilmStripIcon} items={[
        { label: 'admin', href: '/admin' },
        { label: 'media', href: '/admin/media' },
        { label: 'movies', href: data.listHref },
        { label: 'edit review' }
    ]}>edit review</H1WithBreadCrumb>

    <h2 class="mb-3">{data.movie.title}</h2>
    <form method="POST" class="surface-card flex max-w-xl flex-col gap-4 border-l-4 border-yellow p-4">
        <div class="grid gap-3 sm:grid-cols-2">
            <label class="form-label">
                watched date
                <input class="form-field" name="watchedDate" type="date" value={review.watchedDate ?? ''} />
            </label>
            <label class="form-label">
                score out of 10
                <input class="form-field" name="rating" type="number" min="1" max="10" step="1" value={form?.values?.rating ?? (data.review.rating === null ? '' : data.review.rating * 2)} />
            </label>
        </div>
        <label class="flex items-center gap-2 text-secondary">
            <input type="checkbox" name="isRewatch" class="accent-green" checked={review.isRewatch} />
            rewatch
        </label>
        <label class="form-label">
            review
            <textarea class="form-field" name="review" rows="8" value={review.review} required></textarea>
        </label>
        {#if form?.message}<p class="form-feedback text-red" role="alert">{form.message}</p>{/if}
        <div class="flex gap-2">
            <button type="submit" class="button button-primary">save</button>
            <a href={data.listHref} class="button button-secondary">cancel</a>
        </div>
    </form>
</Body>
