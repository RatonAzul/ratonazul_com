<script lang="ts">
    import { enhance } from '$app/forms';

    let { columns, importLabel, feedback }: {
        columns: string;
        importLabel: string;
        feedback: {
            message?: string;
            mode?: string;
            summary?: { incoming: number; existing: number; conflicts: number[]; inserted: number; missingUsers?: number[] };
        } | null;
    } = $props();
    let pending = $state(false);
</script>

<form method="POST" action="?/import" enctype="multipart/form-data" class="surface-card flex flex-col gap-3 border-l-4 border-blue p-3"
    use:enhance={() => {
        pending = true;
        return async ({ update }) => {
            try { await update({ reset: false }); }
            finally { pending = false; }
        };
    }}>
    <label class="flex flex-col gap-1 text-secondary">
        {columns}
        <input type="file" name="csv" accept=".csv,text/csv" required class="max-w-full text-secondary file:mr-2 file:border-0 file:bg-bg3 file:px-3 file:py-2 file:text-fg0" />
    </label>
    <div class="flex flex-wrap gap-2">
        <button class="button button-secondary" type="submit" name="mode" value="preview" disabled={pending}>preview import</button>
        <button class="button button-accent" type="submit" name="mode" value="import" disabled={pending}>{importLabel}</button>
    </div>
    {#if feedback?.message}<p role="alert" class="text-secondary text-red">{feedback.message}</p>{/if}
    {#if feedback?.summary}
        <p role="status" class="text-secondary">
            {feedback.mode === 'preview' ? `${feedback.summary.incoming} ready to import` : `${feedback.summary.inserted} imported`}
            · {feedback.summary.existing} already imported · {feedback.summary.conflicts.length} conflicts
        </p>
        {#if feedback.summary.conflicts.length}
            <p class="break-words text-secondary text-yellow">Conflicting IDs ({feedback.mode === 'preview' ? 'will be skipped' : 'skipped'}): {feedback.summary.conflicts.join(', ')}.</p>
        {/if}
    {/if}
    {#if feedback?.summary?.missingUsers?.length}
        <p role="alert" class="break-words text-secondary text-yellow">
            Import the missing legacy user IDs first ({feedback.summary.missingUsers.join(', ')}).
        </p>
    {/if}
</form>
