<script lang="ts">
    import { FilmStripIcon } from 'phosphor-svelte';
    import Body from '$lib/components/shared/Body.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import { formatExactDate } from '$lib/utils/shared/dates';
    import type { ActionData, PageData } from './$types';

    let { data, form }: { data: PageData; form: ActionData } = $props();
    let { movie, listHref } = $derived(data);
</script>

<Body>
    <H1WithBreadCrumb icon={FilmStripIcon} items={[
        { label: 'admin', href: '/admin' },
        { label: 'media', href: '/admin/media' },
        { label: 'movies', href: listHref },
        { label: 'edit' }
    ]}>edit movie</H1WithBreadCrumb>

    <form method="POST" class="surface-card flex max-w-xl flex-col gap-4 border-l-4 border-yellow p-4">
        <label class="form-label">
            title
            <input class="form-field" name="title" value={form?.values?.title ?? movie.title} maxlength="500" required />
        </label>
        <div class="grid gap-3 sm:grid-cols-2">
            <label class="form-label">
                TMDB ID
                <input class="form-field" name="tmdbId" type="number" min="1" step="1" value={form?.values?.tmdbId ?? movie.tmdbId ?? ''} />
            </label>
            <label class="form-label">
                release year
                <input class="form-field" name="year" type="number" min="1" max="9999" step="1" value={form?.values?.year ?? movie.year ?? ''} />
            </label>
        </div>
        <label class="form-label">
            image URL
            <input class="form-field" name="image" type="url" maxlength="2000" value={form?.values?.image ?? movie.image ?? ''} />
        </label>
        <dl class="flex flex-wrap gap-x-4 gap-y-2 text-meta text-gray">
            <div><dt>local ID</dt><dd class="text-fg0">{movie.id}</dd></div>
            <div><dt>created</dt><dd class="text-fg0">{formatExactDate(movie.createdAt)}</dd></div>
            <div><dt>last updated</dt><dd class="text-fg0">{formatExactDate(movie.updatedAt)}</dd></div>
        </dl>
        {#if form?.message}<p class="form-feedback text-red" role="alert">{form.message}</p>{/if}
        <div class="flex gap-2">
            <button type="submit" class="button button-primary">save</button>
            <a href={listHref} class="button button-secondary">cancel</a>
        </div>
    </form>
</Body>
