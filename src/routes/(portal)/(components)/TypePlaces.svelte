<script lang="ts">
	import Art from '$lib/illustrations/Art.svelte';
	import type { AreaSummary } from '$lib/types/portal/areas';
	import type { Place } from '$lib/types/portal/places';
	import { AREA_KINDS, inArea } from '$lib/utils/portal/areas';
	import { moodFor } from '$lib/utils/portal/moods';
	import { matchesSearch, normalizeText } from '$lib/utils/portal/places';
	import { PLACE_TYPES, placeTypePath, type PlaceType } from '$lib/utils/portal/placeTypes';
	import { areaPath } from '$lib/utils/portal/seo';
	import BrandMark from './BrandMark.svelte';
	import PageMeta from './PageMeta.svelte';
	import PlaceLinks from './PlaceLinks.svelte';

	interface Props {
		type: PlaceType;
		/** Lugares deste tipo (já filtrados). */
		places: Place[];
		/** Quantos lugares de cada tipo há aqui (os botões dos outros tipos só aparecem se houver). */
		counts: Record<string, number>;
		/** Sem área: a cidade toda, agrupada por bairro. */
		area?: Pick<AreaSummary, 'slug' | 'name' | 'kind'> | null;
	}

	let { type, places, counts, area = null }: Props = $props();

	const mood = $derived(moodFor(type.filter));
	const where = $derived(area ? inArea(area.name) : 'em Belo Horizonte');
	const heading = $derived(`${type.heading} ${where}`);
	const mapHref = $derived(`/?${new URLSearchParams({ ...(area && { area: area.slug }), filtro: type.slug })}`);
	// Outros tipos: as ocasiões sempre (são o atalho mais procurado) e a categoria aberta, se for uma.
	const otherTypes = $derived(PLACE_TYPES.filter((other) => (other.occasion || other === type) && counts[other.slug] > 0));

	let search = $state('');
	const query = $derived(normalizeText(search.trim()));
	const found = $derived(
		query
			? places.filter((place) => matchesSearch(place, search) || normalizeText(place.community ?? place.neighborhood ?? '').includes(query))
			: places
	);

	// Cidade toda: agrupado por bairro/comunidade (o nome leva à lista só daquele lugar).
	const groups = $derived.by(() => {
		if (area) return [];
		const byArea = Map.groupBy(found, (place) => place.community ?? place.neighborhood ?? 'Outros lugares');
		return [...byArea]
			.map(([name, items]) => ({ name, slug: items[0].areaSlug, places: items }))
			.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
	});
	const areaCount = $derived(new Set(places.map((place) => place.community ?? place.neighborhood)).size);
</script>

<PageMeta
	title={`${heading}${area ? ', Belo Horizonte' : ''}`}
	description={`${places.length} ${type.heading.toLowerCase()} ${where}${area ? ', em Belo Horizonte' : `, em ${areaCount} bairros e comunidades`}: com endereço, telefone e como chegar.`}
/>

<main class="mx-auto min-h-dvh max-w-2xl space-y-5 bg-gray-50 p-4">
	<BrandMark />
	<nav class="text-sm font-medium">
		{#if area}
			<a href={areaPath(area.slug)} class="text-indigo-600 hover:underline">← Lugares {inArea(area.name)}</a>
		{:else}
			<a href="/lugares/por-tipo" class="text-indigo-600 hover:underline">← Lugares por tipo</a>
		{/if}
	</nav>

	<header style:background={mood?.card} class="relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-900/5">
		<span aria-hidden="true" class="absolute -right-2 -bottom-4 text-8xl opacity-20 select-none">{type.emoji}</span>
		<p class="text-sm font-semibold" style:color={area ? AREA_KINDS[area.kind].color : mood?.accent}>
			{area ? area.name : 'Belo Horizonte'}
		</p>
		<h1 class="font-poster mt-1 text-3xl text-gray-900 sm:text-4xl">{heading}</h1>
		<p class="mt-2 text-sm text-gray-500">
			{places.length} lugares{area ? '' : ` em ${areaCount} bairros e comunidades`}
		</p>
		<a
			href={mapHref}
			class="relative mt-4 inline-block rounded-full px-4 py-2 text-sm font-semibold text-white shadow-sm hover:brightness-110"
			style:background={mood?.accent ?? 'var(--color-indigo-600)'}
		>
			<Art emoji="🗺️" /> Ver no mapa
		</a>
	</header>

	{#if otherTypes.length > 1}
		<nav aria-label="Outros tipos" class="-mx-4 flex scrollbar-none gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
			{#each otherTypes as other (other.slug)}
				<a
					href={placeTypePath(other.slug, area?.slug)}
					aria-current={other === type ? 'page' : undefined}
					class={[
						'shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium whitespace-nowrap',
						other === type ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-100'
					]}
				>
					{other.emoji} {other.label} <span class="opacity-60">{counts[other.slug]}</span>
				</a>
			{/each}
		</nav>
	{/if}

	{#if places.length > 8}
		<input
			type="search"
			bind:value={search}
			placeholder={area ? 'Buscar pelo nome ou rua' : 'Buscar pelo nome, rua ou bairro'}
			aria-label="Buscar nesta lista"
			class="w-full rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none"
		/>
	{/if}

	{#if !found.length}
		<p class="rounded-2xl bg-white p-4 text-sm text-gray-500 shadow-sm">
			{#if query}
				Nada com "{search.trim()}" nesta lista.
			{:else}
				Ainda não há lugares deste tipo aqui. <a href={mapHref} class="font-medium text-indigo-600 hover:underline">Sugira um pelo mapa</a>.
			{/if}
		</p>
	{:else if area}
		<PlaceLinks places={found} withCategory={type.occasion} />
	{:else}
		{#each groups as group (group.name)}
			<section class="space-y-2">
				<h2 class="flex items-baseline justify-between gap-2 px-1 font-semibold text-gray-900">
					{#if group.slug}
						<a href={placeTypePath(type.slug, group.slug)} class="hover:text-indigo-700 hover:underline">{group.name}</a>
					{:else}
						{group.name}
					{/if}
					<span class="text-sm font-normal text-gray-400">{group.places.length}</span>
				</h2>
				<PlaceLinks places={group.places} withCategory={type.occasion} />
			</section>
		{/each}
	{/if}
</main>
