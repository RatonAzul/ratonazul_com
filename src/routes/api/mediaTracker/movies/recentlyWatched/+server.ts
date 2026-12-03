import { json } from '@sveltejs/kit';
import { mediaTrackerApi } from '$lib/api/base';
import type { RecentlyReviewedMovie } from '$lib/types/mediaTracker/movies';

export async function GET() {
    const items = await mediaTrackerApi.get<RecentlyReviewedMovie[]>('/webMovieInfo/recentlyReviewed');
    return json(items.map(({ movie, review }) => ({
        movie: { id: movie.id, title: movie.title, year: movie.year, image: movie.image },
        review: {
            id: review.id, watchedDate: review.watchedDate,
            publicationDay: review.publicationDay, isRewatch: review.isRewatch, rating: review.rating
        }
    })));
}
