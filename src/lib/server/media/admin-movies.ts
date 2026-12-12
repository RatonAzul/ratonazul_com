import { error, redirect } from '@sveltejs/kit';
import { auth } from '$lib/server/auth';

export type AdminMovie = {
    id: number;
    tmdbId: number | null;
    title: string;
    year: number | null;
    image: string | null;
    createdAt: string;
    updatedAt: string;
};

export type AdminMoviePage = {
    items: {
        movie: AdminMovie;
        latestReviewDate: string;
        reviews: { id: number; rating: number | null; isRewatch: boolean; watchedDate: string; preview: string }[];
    }[];
    page: number;
    totalPages: number;
};

export type AdminMovieReview = {
    movie: AdminMovie;
    review: {
        id: number;
        watchedDate: string | null;
        rating: number | null;
        isRewatch: boolean;
        review: string;
    };
};

export function adminReviewEndpoint(movieId: number, reviewId: number) {
    return `/letterboxd/movies/${movieId}/reviews/${reviewId}`;
}

export const movieAdminOptions = { claims: { manageLetterboxd: true } };

export async function requireMediaAdmin(request: Request) {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) redirect(303, '/');
    if (session.user.role !== 'admin') error(403, 'Forbidden');
    return session.user.id;
}

export function positiveInteger(value: string) {
    if (!/^\d+$/.test(value)) return null;
    const number = Number(value);
    return Number.isSafeInteger(number) && number > 0 ? number : null;
}
