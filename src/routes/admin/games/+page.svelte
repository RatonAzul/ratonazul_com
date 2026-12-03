<script lang="ts">
    import { GameControllerIcon, UsersIcon } from 'phosphor-svelte';
    import AdminSectionCard from '$lib/components/admin/AdminSectionCard.svelte';
    import { pageColors } from '$lib/utils/page-colors';
    import Body from '$lib/components/shared/Body.svelte';
    import H1WithBreadCrumb from '$lib/components/shared/H1WithBreadCrumb.svelte';
    import { gameIcons, preferredGameIcons } from '$lib/components/shared/game-icons';
    import { games, type Game } from '$lib/utils/games';

    const slugs = Object.keys(games) as Game[];
</script>

<Body>
    <H1WithBreadCrumb icon={GameControllerIcon} items={[{ label: 'admin', href: '/admin' }, { label: 'games' }]}>games</H1WithBreadCrumb>
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {#each slugs as slug (slug)}
            <AdminSectionCard href={`/admin/games/${slug}`} title={games[slug].name} icon={gameIcons[slug]}
                color={pageColors.games} description="view the calendar and manage daily results" />
        {/each}
        <AdminSectionCard href="/admin/games/calendar-players" title="calendar players" icon={UsersIcon}
            color={pageColors.games} description="choose the two players used for automatic calendar events" />
        <AdminSectionCard href="/admin/games/rngdle" title="rngdle" icon={preferredGameIcons.rngdle}
            color={pageColors.games} description="import and browse player rolls" />
        <AdminSectionCard href="/admin/games/legacy-la-palabra-del-dia" title="legacy la palabra del día"
            icon={gameIcons['la-palabra-del-dia']} color={pageColors.games} description="import and browse archived boards" />
    </div>
</Body>
