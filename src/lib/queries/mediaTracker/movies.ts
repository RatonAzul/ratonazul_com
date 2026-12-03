import { browser } from '$app/environment';
import { createQuery } from '@tanstack/svelte-query';
import { ONE_HOUR } from '$lib/queries/base';
import type { RecentlyReviewedMovie } from '$lib/types/mediaTracker/movies';

export function createRecentlyWatchedMoviesQuery() {
    return createQuery<RecentlyReviewedMovie[]>(() => ({
        queryKey: ['recentlyWatchedMovies'],
        queryFn: async () => {
            const response = await fetch('/api/mediaTracker/movies/recentlyWatched');
            if (!response.ok) throw new Error('Failed to load recently watched movies.');
            return response.json();
        },
        staleTime: ONE_HOUR,
        enabled: browser
    }));
}
