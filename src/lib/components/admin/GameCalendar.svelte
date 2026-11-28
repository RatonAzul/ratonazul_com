<script lang="ts">
    import GameParticipationLegend, { gameParticipationDay } from './GameParticipationLegend.svelte';
    import MonthPicker from '$lib/components/shared/MonthPicker.svelte';

    let { year, currentYear, counts, date, today }: {
        year: number;
        currentYear: number;
        counts: Record<string, number>;
        date: string;
        today: string;
    } = $props();

</script>

<MonthPicker
    {date}
    {today}
    plainRange
    firstDate="2026-01-01"
    lastYear={currentYear}
    id="game-calendar-months"
    label="Daily results calendar"
    dayHref={(day) => `?year=${year}&date=${day}`}
    yearHref={(target) => `?year=${target}`}
    dayStatus={(day) => gameParticipationDay(counts[day] ?? 0, day > today)}
>
    <GameParticipationLegend />
</MonthPicker>
