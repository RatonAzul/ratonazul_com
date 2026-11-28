<script module lang="ts">
    import { calendarDayColors } from '$lib/utils/shared/calendar';

    const participation = [
        { minimum: 0, label: '0', color: 'red' },
        { minimum: 1, label: '1', color: 'blue' },
        { minimum: 2, label: '2–4', color: 'green' },
        { minimum: 5, label: '5–9', color: 'aqua' },
        { minimum: 10, label: '10–19', color: 'yellow' },
        { minimum: 20, label: '20+', color: 'purple' }
    ];

    export function gameParticipationDay(count: number, future = false) {
        const label = `${count} ${count === 1 ? 'player' : 'players'}`;
        if (future) return { className: 'bg-bg2 text-gray', label: label + ', future date' };
        const tier = participation.findLast(tier => count >= tier.minimum) ?? participation[0];
        return { className: 'hover:brightness-125', label, ...calendarDayColors(tier.color) };
    }
</script>

<div class="mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-meta text-gray" aria-label="Calendar participation legend">
    <span>players per day</span>
    {#each participation as tier (tier.minimum)}
        {@const { color, backgroundColor } = calendarDayColors(tier.color)}
        <span class="flex items-center gap-1.5">
            <span class="size-3 border border-current" style:color style:background-color={backgroundColor} aria-hidden="true"></span>
            {tier.label}
        </span>
    {/each}
</div>
