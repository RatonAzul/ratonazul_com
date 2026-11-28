export function denseRanks(sortedScores: readonly number[]) {
    let rank = 0;
    return sortedScores.map((score, index) => {
        if (index === 0 || score !== sortedScores[index - 1]) rank++;
        return rank;
    });
}
