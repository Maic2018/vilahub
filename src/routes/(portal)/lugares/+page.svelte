<script lang="ts">
	import type { AreaKind } from '$lib/types/portal/areas';
	import type { Place } from '$lib/types/portal/places';
	import { normalizeText } from '$lib/utils/portal/places';
	import { AREA_KINDS } from '$lib/utils/portal/areas';
	import { areaPath } from '$lib/utils/portal/seo';
	import type { PageProps } from './$types';
	import PageMeta from '../(components)/PageMeta.svelte';
	import BrandMark from '../(components)/BrandMark.svelte';
	import PlaceLinks from '../(components)/PlaceLinks.svelte';
	import LugaresTabs from '../(components)/LugaresTabs.svelte';
	import { track } from '$lib/analytics/posthog';

	let { data }: PageProps = $props();

	// Comunidades e aglomerados primeiro; bairros (centenas) agrupados por regional.
	const communities = $derived(
		(['aglomerado', 'comunidade'] as AreaKind[]).map((kind) => ({ kind, areas: data.areas.filter((area) => area.kind === kind) }))
	);
	const regionals = $derived.by(() => {
		const byRegional = Map.groupBy(
			data.areas.filter((area) => area.kind === 'bairro'),
			(area) => area.regional ?? 'Sem regional'
		);
		return [...byRegional].sort(([a], [b]) => a.localeCompare(b, 'pt-BR'));
	});
	const total = $derived(data.areas.reduce((sum, area) => sum + area.placeCount, 0));

	// Busca: bairros pelo nome (já estão na página) e lugares da cidade toda (pela API, com uma pausa na digitação).
	const MIN_SEARCH_LENGTH = 2;
	const SEARCH_DELAY_MS = 250;
	let search = $state('');
	let foundPlaces = $state<Place[]>([]);
	let searching = $state(false);
	const query = $derived(search.trim());
	const active = $derived(query.length >= MIN_SEARCH_LENGTH);
	const foundAreas = $derived(active ? data.areas.filter((area) => normalizeText(area.name).includes(normalizeText(query))) : []);

	$effect(() => {
		if (!active) {
			foundPlaces = [];
			return;
		}
		const typed = query;
		searching = true;
		const controller = new AbortController();
		const timer = setTimeout(async () => {
			try {
				const response = await fetch(`/api/portal/places?${new URLSearchParams({ q: typed })}`, { signal: controller.signal });
				foundPlaces = response.ok ? await response.json() : [];
			} catch {
				return; // Busca trocada no meio: a nova resposta é que vale.
			}
			searching = false;
			track('places_searched', { query: typed, places_count: foundPlaces.length, areas_count: foundAreas.length });
		}, SEARCH_DELAY_MS);
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	});
</script>

<PageMeta
	title="Lugares de Belo Horizonte por bairro e comunidade"
	description={`Comércios, serviços, restaurantes, igrejas, escolas e praças de ${data.areas.length} bairros, vilas e aglomerados de Belo Horizonte.`}
/>

{#snippet areaLinks(areas: typeof data.areas)}
	<ul class="grid gap-1 p-2 sm:grid-cols-2">
		{#each areas as area (area.slug)}
			<li>
				<a href={areaPath(area.slug)} class="flex justify-between gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-gray-50">
					<span class="font-medium text-gray-900">{area.name}</span>
					<span class="text-gray-400">{area.placeCount}</span>
				</a>
			</li>
		{/each}
	</ul>
{/snippet}

<main class="mx-auto min-h-dvh max-w-2xl space-y-6 bg-gray-50 p-4">
	<header class="flex items-center justify-between">
		<div>
			<BrandMark />
			<p class="mt-3 text-sm font-semibold text-magenta">Lugares</p>
			<h1 class="font-poster mt-1 text-4xl text-gray-900 sm:text-5xl">Belo Horizonte</h1>
			<p class="mt-2 text-sm text-gray-500">{total} lugares em {data.areas.length} bairros e comunidades</p>
		</div>
		<a href="/" class="shrink-0 max-sm:app:hidden text-sm font-medium whitespace-nowrap text-indigo-600 hover:underline">← Mapa</a>
	</header>

	<LugaresTabs current="region" />

	<input type="search" bind:value={search} placeholder="Buscar lugar ou bairro: padaria, pizzaria, Savassi..." aria-label="Buscar lugar ou bairro" class="w-full rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none" />

	{#if active}
		<section aria-live="polite" class="space-y-4">
			{#if foundAreas.length}
				<div class="rounded-2xl bg-white shadow-sm">
					<h2 class="border-b border-gray-100 px-4 py-3 font-semibold text-gray-900">
						Bairros e comunidades <span class="font-normal text-gray-400">{foundAreas.length}</span>
					</h2>
					{@render areaLinks(foundAreas)}
				</div>
			{/if}
			<div class="space-y-2">
				<h2 class="font-semibold text-gray-900">
					Lugares {#if !searching}<span class="font-normal text-gray-400">{foundPlaces.length}</span>{/if}
				</h2>
				{#if searching}
					<p class="text-sm text-gray-500">Buscando…</p>
				{:else if foundPlaces.length}
					<PlaceLinks places={foundPlaces} withContext />
				{:else}
					<p class="rounded-2xl bg-white p-4 text-sm text-gray-500 shadow-sm">
						Nenhum lugar com "{query}". Tente outra palavra ou <a href="/" class="font-medium text-indigo-600 hover:underline">sugira o lugar pelo mapa</a>.
					</p>
				{/if}
			</div>
		</section>
	{/if}

	<!-- Com busca, as listas só saem da tela: continuam no HTML para o Google. -->
	<div class={['space-y-6', active && 'hidden']}>
	{#each communities as { kind, areas } (kind)}
		{#if areas.length}
			<section class="rounded-2xl bg-white shadow-sm">
				<h2 class="border-b border-gray-100 px-4 py-3 font-semibold" style:color={AREA_KINDS[kind].color}>
					{AREA_KINDS[kind].plural} <span class="font-normal text-gray-400">{areas.length}</span>
				</h2>
				{@render areaLinks(areas)}
			</section>
		{/if}
	{/each}

	<section class="space-y-3">
		<h2 class="font-semibold text-gray-900">Bairros por regional</h2>
		{#each regionals as [regional, areas] (regional)}
			<!-- Fechado só na tela: a lista continua no HTML, então o Google lê os links mesmo assim. -->
			<details class="group rounded-2xl bg-white shadow-sm">
				<summary
					class="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3 hover:bg-gray-50 [&::-webkit-details-marker]:hidden"
				>
					<h3 class="font-semibold text-gray-900">{regional} <span class="font-normal text-gray-400">{areas.length}</span></h3>
					<span aria-hidden="true" class="text-gray-400 transition-transform group-open:rotate-180">▾</span>
				</summary>
				<div class="border-t border-gray-100">{@render areaLinks(areas)}</div>
			</details>
		{/each}
	</section>
	</div>
</main>
