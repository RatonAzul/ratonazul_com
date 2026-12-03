export type RecentlyReviewedMovie = {
    movie: {
        id: number;
        title: string;
        year: number | null;
        image: string | null;
    };
    review: {
        id: number;
        watchedDate: string | null;
        publicationDay: string | null;
        isRewatch: boolean;
        rating: number | null;
    };
};
