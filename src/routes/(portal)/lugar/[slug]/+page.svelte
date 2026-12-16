<script lang="ts">
	import { page } from '$app/state';
	import { inArea } from '$lib/utils/portal/areas';
	import { CATEGORIES, directionsLink, whatsappLink } from '$lib/utils/portal/places';
	import { areaPath, categoryAnchor, jsonLdScript, placeDescription, placeJsonLd, placePath } from '$lib/utils/portal/seo';
	import type { PageProps } from './$types';
	import BrandMark from '../../(components)/BrandMark.svelte';
	import PageMeta from '../../(components)/PageMeta.svelte';
	import PlaceLinks from '../../(components)/PlaceLinks.svelte';

	let { data }: PageProps = $props();

	const place = $derived(data.place);
	const category = $derived(CATEGORIES[place.category]);
	const areaName = $derived(place.community ?? place.neighborhood);
	const backLink = $derived(place.areaSlug ? `${areaPath(place.areaSlug)}#${categoryAnchor(place.category)}` : '/lugares');
	// ~150 m em volta do ponto no mapa incorporado do OpenStreetMap (sem JavaScript nosso).
	const MAP_SPAN = 0.0015;
	const mapUrl = $derived(
		`https://www.openstreetmap.org/export/embed.html?bbox=${place.longitude - MAP_SPAN},${place.latitude - MAP_SPAN},${place.longitude + MAP_SPAN},${place.latitude + MAP_SPAN}&layer=mapnik&marker=${place.latitude},${place.longitude}`
	);
</script>

<PageMeta
	title={`${place.name} · ${areaName ?? 'Belo Horizonte'}`}
	description={placeDescription(place)}
	jsonLd={jsonLdScript(placeJsonLd(place, page.url.origin + placePath(place)))}
/>

<main class="mx-auto min-h-dvh max-w-2xl space-y-6 bg-gray-50 p-4">
	<BrandMark />
	<nav class="flex items-center justify-between text-sm font-medium">
		<a href={backLink} class="text-indigo-600 hover:underline">← {category.label}{areaName ? ` ${inArea(areaName)}` : ''}</a>
		<a href={place.areaSlug ? `/?area=${place.areaSlug}` : '/?area=bh'} class="text-indigo-600 max-sm:app:hidden hover:underline">Mapa</a>
	</nav>

	<article class="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
		<header>
			<p class="text-sm font-medium" style:color={category.color}>{category.emoji} {category.label}</p>
			<h1 class="font-poster mt-1 text-3xl text-gray-900 sm:text-4xl">{place.name}</h1>
			<p class="text-gray-500">
				{[place.address, place.community, place.neighborhood, 'Belo Horizonte · MG'].filter(Boolean).join(' · ')}
			</p>
		</header>

		{#if place.description}
			<p class="text-gray-700">{place.description}</p>
		{/if}

		<div class="flex flex-wrap gap-2 text-sm font-medium">
			<a href={directionsLink(place)} target="_blank" rel="noopener" class="rounded-full bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700">
				Como chegar
			</a>
			{#if place.phone}
				<a href={`tel:${place.phone.replace(/[^\d+]/g, '')}`} class="rounded-full border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50">
					Ligar: {place.phone}
				</a>
			{/if}
			{#if place.whatsapp}
				<a href={whatsappLink(place.whatsapp)} target="_blank" rel="noopener" class="rounded-full border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50">
					WhatsApp
				</a>
			{/if}
		</div>

		<iframe title={`Mapa: ${place.name}`} src={mapUrl} loading="lazy" class="h-64 w-full rounded-xl border-0"></iframe>

		<p class="text-xs text-gray-500">
			Informação errada ou o lugar fechou? <a href={place.areaSlug ? `/?area=${place.areaSlug}` : "/?area=bh"} class="text-indigo-600 hover:underline">Abra o mapa</a>, clique no ponto e
			em "Sugerir alteração".
		</p>
	</article>

	{#if data.related.length}
		<section class="space-y-2">
			<h2 class="font-semibold text-gray-900">Outros lugares em {category.label}{areaName ? ` ${inArea(areaName)}` : ''}</h2>
			<PlaceLinks places={data.related} />
		</section>
	{/if}
</main>
