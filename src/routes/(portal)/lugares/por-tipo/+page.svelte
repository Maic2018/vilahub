<script lang="ts">
	import type { EventTheme } from '$lib/types/portal/places';
	import { EVENT_THEMES, eventThemeMapPath } from '$lib/utils/portal/eventThemes';
	import { moodFor } from '$lib/utils/portal/moods';
	import { PLACE_TYPES, placeTypePath } from '$lib/utils/portal/placeTypes';
	import type { PageProps } from './$types';
	import BrandMark from '../../(components)/BrandMark.svelte';
	import LugaresTabs from '../../(components)/LugaresTabs.svelte';
	import PageMeta from '../../(components)/PageMeta.svelte';

	let { data }: PageProps = $props();

	const withPlaces = $derived(PLACE_TYPES.filter((type) => data.counts[type.slug] > 0));
	const occasions = $derived(withPlaces.filter((type) => type.occasion));
	const categories = $derived(withPlaces.filter((type) => !type.occasion));
	// Corrida e Réveillon são eventos (não lugares): o cartão abre o mapa com os alfinetes do tema.
	// Natal fica de fora: já passou.
	const eventThemes = $derived(
		(Object.keys(EVENT_THEMES) as EventTheme[]).filter((theme) => theme !== 'christmas' && data.eventCounts[theme] > 0)
	);
</script>

<PageMeta
	title="Lugares de Belo Horizonte por tipo: para date, noite, crianças e mais"
	description="Lugares para um date, para uma noite agitada e para ir com crianças em Belo Horizonte, além de comércios, restaurantes, serviços, saúde, escolas e praças."
/>

<main class="mx-auto min-h-dvh max-w-2xl space-y-6 bg-gray-50 p-4">
	<header class="flex items-center justify-between">
		<div>
			<BrandMark />
			<p class="mt-3 text-sm font-semibold text-magenta">Lugares</p>
			<h1 class="font-poster mt-1 text-4xl text-gray-900 sm:text-5xl">Belo Horizonte</h1>
			<p class="mt-2 text-sm text-gray-500">Escolha o que você procura e veja a lista de lugares.</p>
		</div>
		<a href="/" class="shrink-0 text-sm font-medium whitespace-nowrap text-indigo-600 hover:underline max-sm:app:hidden">← Mapa</a>
	</header>

	<LugaresTabs current="type" />

	<section class="space-y-3">
		<h2 class="font-semibold text-gray-900">Para que ocasião</h2>
		<ul class="grid gap-3 sm:grid-cols-3">
			{#each occasions as type (type.slug)}
				{@const mood = moodFor(type.filter)}
				<li>
					<a
						href={placeTypePath(type.slug)}
						style:background={mood?.card}
						class="flex items-center gap-3 rounded-2xl p-4 shadow-sm ring-1 ring-gray-900/5 transition-transform hover:-translate-y-0.5 sm:flex-col sm:items-start"
					>
						<span aria-hidden="true" class="text-4xl leading-none">{type.emoji}</span>
						<span>
							<span class="block font-bold" style:color={mood?.accent}>{type.label}</span>
							<span class="text-sm text-gray-500">{data.counts[type.slug]} lugares</span>
						</span>
					</a>
				</li>
			{/each}
		</ul>
	</section>

	{#if eventThemes.length}
		<section class="space-y-3">
			<h2 class="font-semibold text-gray-900">Eventos no mapa</h2>
			<ul class="grid gap-3 sm:grid-cols-3">
				{#each eventThemes as theme (theme)}
					{@const mood = moodFor(theme)}
					<li>
						<a
							href={theme === 'newYear' ? '/reveillon' : eventThemeMapPath(theme)}
							style:background={mood?.card}
							class="flex items-center gap-3 rounded-2xl p-4 shadow-sm ring-1 ring-gray-900/5 transition-transform hover:-translate-y-0.5 sm:flex-col sm:items-start"
						>
							<span aria-hidden="true" class="text-4xl leading-none">{EVENT_THEMES[theme].emoji}</span>
							<span>
								<span class="block font-bold" style:color={mood?.accent}>{EVENT_THEMES[theme].label}</span>
								<span class="text-sm text-gray-500">{data.eventCounts[theme]} {data.eventCounts[theme] === 1 ? 'evento' : 'eventos'}</span>
							</span>
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}

	<section class="space-y-3">
		<h2 class="font-semibold text-gray-900">Por categoria</h2>
		<ul class="grid gap-1 rounded-2xl bg-white p-2 shadow-sm sm:grid-cols-2">
			{#each categories as type (type.slug)}
				<li>
					<a href={placeTypePath(type.slug)} class="flex items-center justify-between gap-2 rounded-lg px-2 py-2 text-sm hover:bg-gray-50">
						<span class="font-medium text-gray-900"><span aria-hidden="true">{type.emoji}</span> {type.label}</span>
						<span class="text-gray-400">{data.counts[type.slug]}</span>
					</a>
				</li>
			{/each}
		</ul>
	</section>
</main>
