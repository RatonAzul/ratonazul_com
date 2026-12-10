export function getProgressPercentage(total: number, progress: number) {
    if (total === 0) return 100;
    else return Math.round((progress * 100) / total);
}

export function getRecentlyWatchedListSize(currentSessionCount: number) {
    // The empty current card occupies one slot too.
    return 5 - Math.max(1, Math.min(4, currentSessionCount));
}
