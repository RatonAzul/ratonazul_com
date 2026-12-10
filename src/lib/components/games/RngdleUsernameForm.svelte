<script lang="ts">
    import { enhance } from '$app/forms';

    let { username, message, saved, action = '?/saveRngdle' }: { action?: string; username: string | null; message?: string; saved?: boolean } = $props();
    let saving = $state(false);
</script>

<form method="POST" {action} class="flex flex-wrap items-end gap-2" use:enhance={() => {
    saving = true;
    return async ({ update }) => { try { await update(); } finally { saving = false; } };
}}>
    <label class="form-label min-w-0 flex-1">
        RNGdle username
        <input class="form-field w-full" name="rngdleUsername" value={username ?? ''} maxlength="64" autocomplete="off" />
    </label>
    <button type="submit" class="button button-primary" disabled={saving}>{saving ? 'saving…' : 'save'}</button>
</form>
{#if message}
    <p class="form-feedback {saved ? 'text-green' : 'text-red'}" role={saved ? 'status' : 'alert'}>{message}</p>
{/if}
