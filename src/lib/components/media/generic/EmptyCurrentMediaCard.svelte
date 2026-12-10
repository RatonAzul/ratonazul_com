<script lang="ts">
    let { message }: { message: string } = $props()
</script>

<p class="surface-card grid min-h-20 w-full place-items-center px-3 text-center text-secondary text-gray">{message}</p>
