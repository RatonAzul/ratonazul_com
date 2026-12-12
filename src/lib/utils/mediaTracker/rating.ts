export function mediaRatingColor(score: number | null, maxScore = 10) {
    if (score === null || !Number.isFinite(score) || score <= 0 || !Number.isFinite(maxScore) || maxScore <= 0) return 'gray';
    const rating = score * 10 / maxScore;
    if (rating >= 8) return 'green';
    if (rating > 5) return 'yellow';
    return 'red';
}

export const mediaRatingText = { gray: 'text-gray', green: 'text-green', yellow: 'text-yellow', red: 'text-red' } as const;
export const mediaRatingFill = { gray: 'bg-gray', green: 'bg-green', yellow: 'bg-yellow', red: 'bg-red' } as const;
