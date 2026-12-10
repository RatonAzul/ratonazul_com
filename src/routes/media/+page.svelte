<script lang="ts">
    import { TelevisionSimpleIcon } from "phosphor-svelte";

    import Body from "$lib/components/shared/Body.svelte";
    import CustomH1 from "$lib/components/shared/CustomH1.svelte";
    import SectionSeparator from "$lib/components/shared/SectionSeparator.svelte";
    import CustomH2 from "$lib/components/shared/CustomH2.svelte";
    import BookSection from "$lib/components/media/books/BookSection.svelte";
    import {createCurrentlyReadingBooksQuery, createRecentlyReadBooksQuery} from "$lib/queries/mediaTracker/books";
    import {createCurrentlyWatchingAnimeQuery, createRecentlyWatchedAnimeQuery} from "$lib/queries/mediaTracker/anime";
    import AnimeSection from "$lib/components/media/anime/AnimeSection.svelte";
    import RecentlyWatchedMovies from "$lib/components/media/movies/RecentlyWatchedMovies.svelte";
    import MangaSection from "$lib/components/media/manga/MangaSection.svelte";
    import {createCurrentlyReadingMangaQuery, createRecentlyReadMangaQuery} from "$lib/queries/mediaTracker/manga";

    const currentlyReadingBooks = createCurrentlyReadingBooksQuery();
    const recentlyReadBooks = createRecentlyReadBooksQuery();

    const currentlyWatchingAnime = createCurrentlyWatchingAnimeQuery();
    const recentlyWatchedAnime = createRecentlyWatchedAnimeQuery();

    const currentlyReadingManga = createCurrentlyReadingMangaQuery();
    const recentlyReadManga = createRecentlyReadMangaQuery();
</script>

<Body>
    <CustomH1 icon={TelevisionSimpleIcon}>media</CustomH1>
    <div class="grid w-full grid-cols-1 lg:grid-cols-2 lg:gap-x-8">

        <div class="grid grid-cols-1 gap-8 lg:col-span-2 lg:grid-cols-2">
            <!-- BOOKS -->
            <div class="flex min-w-0 flex-col">
                <CustomH2 class="mb-3">books</CustomH2>
                <BookSection {currentlyReadingBooks} {recentlyReadBooks}/>
            </div>

            <SectionSeparator class="my-0! lg:hidden" />

            <div class="flex min-w-0 flex-col">
                <CustomH2 class="mb-3">movies</CustomH2>
                <RecentlyWatchedMovies />
            </div>
        </div>

        <SectionSeparator class="lg:col-span-2" />

        <div class="grid grid-cols-1 gap-8 lg:col-span-2 lg:grid-cols-2">
            <div class="flex min-w-0 flex-col">
                <CustomH2 class="mb-3">anime</CustomH2>
                <AnimeSection {currentlyWatchingAnime} {recentlyWatchedAnime}/>
            </div>
            <SectionSeparator class="my-0! lg:hidden" />

            <div class="flex min-w-0 flex-col">
                <CustomH2 class="mb-3">manga</CustomH2>
                <MangaSection {currentlyReadingManga} {recentlyReadManga}/>
            </div>
        </div>
    </div>
</Body>
