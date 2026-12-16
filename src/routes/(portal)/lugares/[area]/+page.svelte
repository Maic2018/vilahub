<script lang="ts">
	import type { Category } from '$lib/types/portal/places';
	import { AREA_KINDS, inArea } from '$lib/utils/portal/areas';
	import { CATEGORIES, matchesSearch } from '$lib/utils/portal/places';
	import { categoryAnchor, muralPath } from '$lib/utils/portal/seo';
	import { moodFor } from '$lib/utils/portal/moods';
	import { countPlaceTypes, PLACE_TYPES, placeTypePath } from '$lib/utils/portal/placeTypes';
	import type { PageProps } from './$types';
	import BrandMark from '../../(components)/BrandMark.svelte';
	import PageMeta from '../../(components)/PageMeta.svelte';
	import PlaceLinks from '../../(components)/PlaceLinks.svelte';

	let { data }: PageProps = $props();

	const area = $derived(data.area);
	const groups = $derived(
		(Object.keys(CATEGORIES) as Category[])
			.map((category) => ({ category, places: data.places.filter((place) => place.category === category) }))
			.filter((group) => group.places.length)
	);

	// Atalhos para as ocasiões com lugares aqui: /lugares/savassi/para-date.
	const occasions = $derived.by(() => {
		const counts = countPlaceTypes(data.places);
		return PLACE_TYPES.filter((type) => type.occasion && counts[type.slug] > 0).map((type) => ({ type, count: counts[type.slug] }));
	});

	let search = $state('');
	const active = $derived(search.trim().length > 0);
	const found = $derived(active ? data.places.filter((place) => matchesSearch(place, search)) : []);
</script>

<PageMeta
	title={`Lugares ${inArea(area.name)} · Belo Horizonte`}
	description={`Comércios, serviços, restaurantes, igrejas, escolas e praças ${inArea(area.name)} (${AREA_KINDS[area.kind].label.toLowerCase()}${area.regional ? `, ${area.regional}` : ''}), em Belo Horizonte: ${data.places.length} lugares com endereço e contato.`}
/>

<main class="mx-auto min-h-dvh max-w-2xl space-y-6 bg-gray-50 p-4">
	<BrandMark />
	<nav class="flex items-center justify-between text-sm font-medium">
		<a href="/lugares" class="text-indigo-600 hover:underline">← Todos os bairros</a>
		<a href={`/?area=${area.slug}`} class="text-indigo-600 hover:underline max-sm:app:hidden">Ver no mapa</a>
	</nav>

	<header>
		<p class="text-sm font-semibold" style:color={AREA_KINDS[area.kind].color}>{AREA_KINDS[area.kind].label}</p>
		<h1 class="font-poster mt-1 text-4xl text-gray-900 sm:text-5xl">{area.name}</h1>
		<p class="mt-2 text-sm text-gray-500">
			{[`${data.places.length} lugares`, area.regional, 'Belo Horizonte · MG'].filter(Boolean).join(' · ')} ·
			<a href={muralPath(area.slug)} class="font-medium text-indigo-600 hover:underline">Eventos</a>
		</p>
	</header>

	{#if occasions.length}
		<nav aria-label="Lugares por ocasião" class="flex flex-wrap gap-2">
			{#each occasions as { type, count } (type.slug)}
				{@const mood = moodFor(type.filter)}
				<a
					href={placeTypePath(type.slug, area.slug)}
					style:background={mood?.card}
					class="rounded-full px-3 py-1.5 text-sm font-semibold shadow-sm ring-1 ring-gray-900/5 hover:brightness-95"
				>
					<span style:color={mood?.accent}>{type.emoji} {type.label}</span> <span class="font-normal text-gray-400">{count}</span>
				</a>
			{/each}
		</nav>
	{/if}

	{#if data.places.length}
		<input
			type="search"
			bind:value={search}
			placeholder={`Buscar ${inArea(area.name)}: nome, rua ou serviço`}
			aria-label={`Buscar lugar ${inArea(area.name)}`}
			class="w-full rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none"
		/>
	{/if}

	{#if active}
		<section aria-live="polite" class="space-y-2">
			<h2 class="font-semibold text-gray-900">Resultados <span class="font-normal text-gray-400">{found.length}</span></h2>
			{#if found.length}
				<PlaceLinks places={found} withContext />
			{:else}
				<p class="rounded-2xl bg-white p-4 text-sm text-gray-500 shadow-sm">
					Nada com "{search.trim()}" {inArea(area.name)}. <a href="/lugares" class="font-medium text-indigo-600 hover:underline">Buscar na cidade toda</a>.
				</p>
			{/if}
		</section>
	{/if}

	<!-- Com busca, as categorias só saem da tela: continuam no HTML para o Google. -->
	<div class={['space-y-3', active && 'hidden']}>
		{#each groups as { category, places } (category)}
			<!-- Fechado só na tela: a lista continua no HTML, então o Google lê os links mesmo assim. -->
			<details id={categoryAnchor(category)} class="group rounded-2xl bg-white shadow-sm">
				<summary
					class="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3 hover:bg-gray-50 [&::-webkit-details-marker]:hidden"
				>
					<h2 class="font-semibold text-gray-900">
						{CATEGORIES[category].emoji} {CATEGORIES[category].label}
						<span class="font-normal text-gray-400">{places.length}</span>
					</h2>
					<span aria-hidden="true" class="text-gray-400 transition-transform group-open:rotate-180">▾</span>
				</summary>
				<div class="border-t border-gray-100 p-2">
					<PlaceLinks {places} />
				</div>
			</details>
		{:else}
			<p class="rounded-2xl bg-white p-4 text-sm text-gray-500 shadow-sm">
				Ainda não há lugares cadastrados aqui. <a href={`/?area=${area.slug}`} class="font-medium text-indigo-600 hover:underline">Sugira um pelo mapa</a>.
			</p>
		{/each}
	</div>
</main>
