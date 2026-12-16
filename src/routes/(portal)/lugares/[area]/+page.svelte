<script lang="ts">
	import type { Category } from '$lib/types/portal/places';
	import { AREA_KINDS, inArea } from '$lib/utils/portal/areas';
	import { CATEGORIES } from '$lib/utils/portal/places';
	import { categoryAnchor, muralPath } from '$lib/utils/portal/seo';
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
</script>

<PageMeta
	title={`Lugares ${inArea(area.name)} · Belo Horizonte`}
	description={`Comércios, serviços, restaurantes, igrejas, escolas e praças ${inArea(area.name)} (${AREA_KINDS[area.kind].label.toLowerCase()}${area.regional ? `, ${area.regional}` : ''}), em Belo Horizonte: ${data.places.length} lugares com endereço e contato.`}
/>

<main class="mx-auto min-h-dvh max-w-2xl space-y-6 bg-gray-50 p-4">
	<BrandMark />
	<nav class="flex items-center justify-between text-sm font-medium">
		<a href="/lugares" class="text-indigo-600 hover:underline">← Todos os bairros</a>
		<a href={`/?area=${area.slug}`} class="text-indigo-600 hover:underline">Ver no mapa</a>
	</nav>

	<header>
		<p class="text-xs font-medium tracking-wide uppercase" style:color={AREA_KINDS[area.kind].color}>{AREA_KINDS[area.kind].label}</p>
		<h1 class="text-3xl font-extrabold text-gray-900">{area.name}</h1>
		<p class="text-sm text-gray-500">
			{[`${data.places.length} lugares`, area.regional, 'Belo Horizonte · MG'].filter(Boolean).join(' · ')} ·
			<a href={muralPath(area.slug)} class="font-medium text-indigo-600 hover:underline">Eventos</a>
		</p>
	</header>

	<div class="space-y-3">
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
