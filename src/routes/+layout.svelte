<script lang="ts">
	import './layout.css';
	import { page } from '$app/state';
	import { IconContext } from 'phosphor-svelte';
	import "../app.css";
	import Header from "$lib/components/shared/Header.svelte";
	import {showCrt, theme} from "$lib/stores/globalSettings";
	import Footer from "$lib/components/shared/Footer.svelte";
	import {QueryClientProvider} from "@tanstack/svelte-query";
	import {SvelteQueryDevtools} from "@tanstack/svelte-query-devtools";
	import {PUBLIC_ENVIRONMENT} from "$env/static/public";

	let { data, children } = $props();

	$effect(() => {
		document.documentElement.className= `theme-${theme.current}`;
	})
</script>

<svelte:head>
	<link rel="icon" href="/favicon.ico" sizes="any" />
	<link rel="icon" href="/favicon-16x16.png" type="image/png" sizes="16x16" />
	<link rel="icon" href="/favicon-32x32.png" type="image/png" sizes="32x32" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />
	<link rel="manifest" href="/site.webmanifest" />
</svelte:head>
<QueryClientProvider client={data.queryClient}>
	<IconContext values={{ weight: 'bold' }}>
		<div data-section={page.url.pathname.split('/')[1]} class="theme-{theme.current} w-full min-h-dvh bg-bg0 text-fg0 {showCrt.current ? 'crt' : ''}">
			<div class="min-h-dvh xl:max-w-[80%] mx-auto p-4 flex flex-col items-center relative">
				<Header/>
				{@render children()}
				<Footer showSeparator={page.url.pathname !== '/'} />
			</div>
		</div>
	</IconContext>
	{#if PUBLIC_ENVIRONMENT !== "prod" }
		<SvelteQueryDevtools buttonPosition="bottom-right"/>
	{/if}
	<!-- load color classes so i can dinamically import them later -->
	<div class="text-orange text-aqua border-red border-green border-blue border-yellow border-gray border-aqua border-purple border-orange"></div>
	<div class="bg-red bg-green bg-blue bg-yellow bg-gray bg-aqua bg-purple bg-orange"></div>
</QueryClientProvider>

<style>
	.crt::after {
		content: "";
		position: fixed;
		top: 0;
		left: 0;
		width: 100%;
		height: 100%;
		background-image: linear-gradient(rgba(0, 0, 0, 0.4) 1px, transparent 1px);
		background-size: 2px 2px;
		background-repeat: repeat;
		pointer-events: none;
		z-index: 9999;
	}
</style>