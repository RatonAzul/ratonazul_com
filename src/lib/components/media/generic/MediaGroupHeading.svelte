<script lang="ts">
    import { CheckCircleIcon, PlayCircleIcon } from 'phosphor-svelte';
    import FilledSectionIcon from '$lib/components/shared/FilledSectionIcon.svelte';

    let { title, completed = false }: { title: string; completed?: boolean } = $props();
</script>

<h3 class="plain-h3 flex items-center gap-2 text-secondary text-aqua">
    <FilledSectionIcon icon={completed ? CheckCircleIcon : PlayCircleIcon} color="aqua" compact />
    {title}
</h3>
