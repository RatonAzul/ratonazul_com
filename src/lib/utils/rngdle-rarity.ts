// EP cutoffs from RNGdle's public score-to-percentile table.
const tiers = [
    { minimum: 162292, label: 'mythic', color: 'red' },
    { minimum: 35469, label: 'anomaly', color: 'orange' },
    { minimum: 22293, label: 'epic', color: 'purple' },
    { minimum: 10074, label: 'rare', color: 'blue' },
    { minimum: 5802, label: 'uncommon', color: 'green' },
    { minimum: 2087, label: 'common', color: 'gray' },
    { minimum: 0, label: 'trash', color: 'yellow' }
] as const;

export function rngdleRarity(score: number) {
    return tiers.find(tier => score >= tier.minimum) ?? tiers[6];
}


export function rngdleStatistics(rolls: readonly { total_score: number; badge_count: number }[]) {
    const counts = new Map<string, number>();
    let ep = 0;
    let badges = 0;
    for (const roll of rolls) {
        const { label } = rngdleRarity(roll.total_score);
        counts.set(label, (counts.get(label) ?? 0) + 1);
        ep += roll.total_score;
        badges += roll.badge_count;
    }

    return {
        distribution: tiers.map(({ label, color }) => {
            const count = counts.get(label) ?? 0;
            return { result: label, color, count, share: rolls.length ? count / rolls.length : 0 };
        }),
        averageEP: rolls.length ? ep / rolls.length : null,
        averageBadges: rolls.length ? badges / rolls.length : null
    };
}
