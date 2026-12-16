<script lang="ts">
	import { fade } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import type { Place, PlaceDot, PlaceFilter } from '$lib/types/portal/places';
	import type { Street } from '$lib/types/portal/streets';
	import { AREA_KINDS, DEFAULT_AREA, WHOLE_CITY_NAME, WHOLE_CITY_SLUG, inArea } from '$lib/utils/portal/areas';
	import { isOnStreet, matchesSearch } from '$lib/utils/portal/places';
	import { isChristmasSeason, moodFor } from '$lib/utils/portal/moods';
	import { areaPath, muralPath } from '$lib/utils/portal/seo';
	import type { PageProps } from './$types';
	import AreaPicker from './(components)/AreaPicker.svelte';
	import BrandMark from './(components)/BrandMark.svelte';
	import SantaHat from './(components)/SantaHat.svelte';
	import ChristmasTree from './(components)/ChristmasTree.svelte';
	import CategoryFilter from './(components)/CategoryFilter.svelte';
	import { OCCASIONS, matchesPlaceFilter, occasionFromSearch, placeOccasions } from '$lib/utils/portal/occasions';
	import PlacePanel, { type PlacePanelState } from './(components)/PlacePanel.svelte';
	import PageMeta from './(components)/PageMeta.svelte';
	import PlacesMap, { type MapView } from './(components)/PlacesMap.svelte';
	import StreetCombobox from './(components)/StreetCombobox.svelte';

	let { data }: PageProps = $props();
	let street = $state('');
	let selectedStreet = $state<Street | null>(null);
	// Começa desmarcado: o mapa abre limpo, só com os contornos, até escolher uma categoria ou buscar.
	let filter = $state<PlaceFilter>('none');
	let search = $state('');
	let placePanel = $state<PlacePanelState | null>(null);
	// Clima do filtro marcado (date, noite, crianças, categoria): cor e emojis da caixa do topo.
	// Posições dos emojis: na borda direita e embaixo, longe do nome do bairro.
	const mood = $derived(moodFor(filter));
	const christmas = isChristmasSeason(new Date());
	const EMOJI_SPOTS = [
		'top: 34%; right: 3%; rotate: 12deg',
		'top: 58%; right: 9%; rotate: -10deg',
		'bottom: 5%; right: 3%; rotate: 8deg',
		'bottom: 4%; right: 24%; rotate: -14deg',
		'top: 4%; right: 46%; rotate: 10deg',
		'bottom: 6%; left: 42%; rotate: 16deg'
	];
	let headerHeight = $state(0);

	// Cidade toda: milhares de pontos. Só carrega os da região visível (perto o bastante) ou os da busca.
	const CITY_POINTS_MIN_ZOOM = 15;
	const MIN_CITY_SEARCH_LENGTH = 2;
	const SEARCH_DELAY_MS = 300;
	const CITY_CENTER: [number, number] = [-19.9167, -43.9345];
	const CITY_RADIUS_METERS = 25_000;
	const AREA_RADIUS_METERS = 5_000;

	const isWholeCity = $derived(data.slug === WHOLE_CITY_SLUG);
	const area = $derived(data.area);
	const areaName = $derived(area?.name ?? WHOLE_CITY_NAME);
	// "Voltar para" da cidade toda: a última área aberta neste navegador (na primeira visita, nenhuma).
	const LAST_AREA_KEY = 'vilahub:last-area';
	let lastAreaSlug = $state<string | null>(null);
	const lastArea = $derived(data.areas.find((candidate) => candidate.slug === lastAreaSlug));

	$effect(() => {
		// localStorage pode estar bloqueado (aba anônima, cookies desligados): aí não há "Voltar para".
		try {
			if (area) localStorage.setItem(LAST_AREA_KEY, area.slug);
			else lastAreaSlug = localStorage.getItem(LAST_AREA_KEY);
		} catch {
			// Sem armazenamento: segue sem a última área.
		}
	});

	let mapView = $state<MapView | null>(null);
	let viewPlaces = $state<Place[]>([]);
	let searchResults = $state<Place[]>([]);
	const citySearch = $derived(isWholeCity && search.trim().length >= MIN_CITY_SEARCH_LENGTH);
	const zoomedIn = $derived((mapView?.zoom ?? 0) >= CITY_POINTS_MIN_ZOOM);

	$effect(() => {
		const view = mapView;
		if (!isWholeCity || !view || view.zoom < CITY_POINTS_MIN_ZOOM) {
			viewPlaces = [];
			return;
		}
		const bounds = [view.south, view.west, view.north, view.east].map((value) => value.toFixed(5)).join(',');
		return request(`bounds=${bounds}`, (found) => (viewPlaces = found));
	});

	$effect(() => {
		const query = search.trim();
		if (!citySearch) {
			searchResults = [];
			return;
		}
		return request(new URLSearchParams({ q: query }).toString(), (found) => (searchResults = found), SEARCH_DELAY_MS);
	});

	// Pedido cancelável: mexer no mapa (ou digitar) de novo cancela o anterior.
	function request(params: string, done: (found: Place[]) => void, delay = 0) {
		const controller = new AbortController();
		const timer = setTimeout(async () => {
			try {
				const response = await fetch(`/api/portal/places?${params}`, { signal: controller.signal });
				if (response.ok) done(await response.json());
			} catch {
				// Cancelado ou sem conexão: fica o que já estava no mapa.
			}
		}, delay);
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	}

	// Rua escolhida na lista: o mapa amplia nela, mesmo sem pontos.
	const focusedStreet = $derived(selectedStreet?.name === street ? selectedStreet : null);
	const places = $derived(isWholeCity ? (citySearch ? searchResults : viewPlaces) : data.places);
	const matchingPlaces = $derived(
		places.filter((place) => isOnStreet(place, street) && (citySearch || matchesSearch(place, search)))
	);
	// Buscando (nome ou rua) com tudo desmarcado, mostra os resultados de todas as categorias.
	const shownFilter = $derived<PlaceFilter>(filter === 'none' && (search.trim() || street) ? 'all' : filter);
	const visiblePlaces = $derived(
		matchingPlaces.filter((place) => matchesPlaceFilter({ category: place.category, occasions: placeOccasions(place) }, shownFilter))
	);
	// Cidade toda com o mapa afastado: todos os pontos como bolinhas (respeitando o filtro de categoria).
	const showDots = $derived(isWholeCity && !zoomedIn && !citySearch && !focusedStreet);
	const dots = $derived<PlaceDot[]>(
		showDots ? data.dots.filter(([, , category, occasions = []]) => matchesPlaceFilter({ category, occasions }, filter)) : []
	);
	const categoryCounts = $derived(
		showDots
			? data.dots.map(([, , category, occasions = []]) => ({ category, occasions }))
			: matchingPlaces.map((place) => ({ category: place.category, occasions: placeOccasions(place) }))
	);
	// "lugar pra date", "rolê": sugere a ocasião (a busca por nome continua valendo).
	const suggestedOccasion = $derived.by(() => {
		const occasion = occasionFromSearch(search);
		return occasion && occasion !== filter ? occasion : null;
	});

	type Box = { south: number; west: number; north: number; east: number };
	const corners = (box: Box): [number, number][] => [
		[box.south, box.west],
		[box.north, box.east]
	];
	const cityFrame = $derived.by((): [number, number][] => {
		const points = data.outlines.flatMap((outline) => outline.rings.flat());
		if (!points.length) return [];
		const latitudes = points.map(([latitude]) => latitude);
		const longitudes = points.map(([, longitude]) => longitude);
		return corners({ south: Math.min(...latitudes), west: Math.min(...longitudes), north: Math.max(...latitudes), east: Math.max(...longitudes) });
	});

	// O que o mapa enquadra. Na cidade toda não depende dos pontos da tela, senão cada carga puxaria o mapa.
	const frame = $derived.by((): [number, number][] => {
		if (focusedStreet) {
			// Rua longa que atravessa vários bairros: dentro da área escolhida, enquadra só o trecho dela.
			if (!area || !data.streets.some((candidate) => candidate.name === focusedStreet.name)) return corners(focusedStreet);
			const clipped: Box = {
				south: Math.max(focusedStreet.south, area.south),
				west: Math.max(focusedStreet.west, area.west),
				north: Math.min(focusedStreet.north, area.north),
				east: Math.min(focusedStreet.east, area.east)
			};
			return corners(clipped.south < clipped.north && clipped.west < clipped.east ? clipped : focusedStreet);
		}
		if (isWholeCity) return citySearch ? visiblePlaces.map((place): [number, number] => [place.latitude, place.longitude]) : cityFrame;
		const points = visiblePlaces.map((place): [number, number] => [place.latitude, place.longitude]);
		// Sem filtros, o enquadramento inclui a área inteira, não só os pontos.
		return area && !search && !street && (filter === 'all' || filter === 'none') ? [...points, ...corners(area)] : points;
	});

	const home = $derived(
		area
			? { center: [(area.south + area.north) / 2, (area.west + area.east) / 2] as [number, number], radiusMeters: AREA_RADIUS_METERS }
			: { center: CITY_CENTER, radiusMeters: CITY_RADIUS_METERS }
	);

	const chooseArea = (slug: string) => goto(slug === DEFAULT_AREA ? '/' : `/?area=${slug}`);

	const emptyMessage = $derived.by(() => {
		if (shownFilter === 'none') return 'Escolha Todos ou uma categoria (ou busque um nome ou rua) para ver os pontos.';
		if (focusedStreet) return `Nenhum ponto cadastrado na ${focusedStreet.name}.`;
		if (showDots) return dots.length ? 'Aproxime o mapa ou clique numa bolinha para ver os detalhes dos pontos.' : 'Nenhum ponto nesta categoria.';
		return 'Nenhum ponto encontrado.';
	});
</script>

<PageMeta
	title={`${isWholeCity ? 'Belo Horizonte' : areaName} · Mapa da comunidade`}
	description={isWholeCity
		? 'Mapa dos bairros, vilas e aglomerados de Belo Horizonte: comércios, serviços, restaurantes, igrejas, praças e eventos. Feito pela comunidade.'
		: `Mapa ${inArea(areaName)}, em Belo Horizonte: comércios, serviços, restaurantes, igrejas, praças e eventos. Feito pela comunidade.`}
/>

<svelte:window onkeydown={(event) => event.key === 'Escape' && (placePanel = null)} />

<div class="relative h-dvh w-full">
	<PlacesMap
		areas={isWholeCity ? data.outlines : area ? [area] : []}
		onareaclick={isWholeCity ? chooseArea : undefined}
		{visiblePlaces}
		{dots}
		{frame}
		{home}
		topPadding={headerHeight}
		onsuggestedit={(place) => (placePanel = { mode: 'edit', place })}
		pickedPoint={placePanel?.mode === 'new' ? (placePanel.location ?? null) : null}
		onpickpoint={(location) => (placePanel = { mode: 'new', place: null, location })}
		onviewchange={(view) => (mapView = view)}
	/>

	<header class="pointer-events-none absolute inset-x-0 top-0 z-[1000] p-3">
		<div class="relative mx-auto max-w-3xl">
		{#if christmas}<SantaHat />{/if}
		<div
			bind:clientHeight={headerHeight}
			style:background={mood?.card}
			class="pointer-events-auto relative isolate overflow-hidden rounded-2xl bg-white/95 p-4 shadow-xl ring-1 shadow-gray-900/10 ring-gray-900/5 backdrop-blur"
		>
			{#if christmas}<ChristmasTree />{/if}
			{#if mood}
				<!-- Enfeite do filtro: atrás do conteúdo (isolate + -z-10), sem receber cliques nem ser lido. -->
				{#key filter}
					<div aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10" in:fade={{ duration: 300 }}>
						{#each mood.emojis as emoji, index (index)}
							<span class="absolute text-2xl opacity-40 select-none sm:text-3xl" style={EMOJI_SPOTS[index % EMOJI_SPOTS.length]}>{emoji}</span>
						{/each}
					</div>
				{/key}
			{/if}
			<div class="flex items-start justify-between gap-3">
				<div class="min-w-0 flex-1">
					<BrandMark />
					<div class="mt-2">
						<AreaPicker areas={data.areas} value={data.slug} onchoose={chooseArea} />
					</div>
					<p class="mt-1 text-sm text-gray-500">
						{#if area}
							<span class="font-semibold" style:color={AREA_KINDS[area.kind].color}>{AREA_KINDS[area.kind].label}</span>
							{area.regional ? `na ${area.regional.startsWith('Regional') ? area.regional : `Regional ${area.regional}`}` : 'em Belo Horizonte'}
						{:else}
							Belo Horizonte, MG
						{/if}
						{#if !isWholeCity || lastArea}
							<span aria-hidden="true">—</span>
							<a
								href={isWholeCity && lastArea ? `/?area=${lastArea.slug}` : '/'}
								class="font-medium text-indigo-600 hover:underline"
							>
								{isWholeCity && lastArea ? `voltar para ${lastArea.name}` : 'ver toda BH'}
							</a>
						{/if}
					</p>
				</div>

				<div class="flex shrink-0 gap-2">
					<a
						href={muralPath(data.slug)}
						aria-label="Mural de eventos"
						class="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-100"
					>
						📅<span class="hidden sm:inline"> Mural</span>
					</a>
					<button
						type="button"
						onclick={() => (placePanel = { mode: 'new', place: null })}
						aria-label="Sugerir ponto"
						class="rounded-full bg-magenta px-3 py-1.5 text-sm font-semibold text-white hover:brightness-110"
					>
						<span aria-hidden="true" class="font-bold">+</span> <span class="sm:hidden">Ponto</span><span class="hidden sm:inline">Sugerir ponto</span>
					</button>
				</div>
			</div>

			<div class="mt-3 flex gap-2">
				<input
					type="search"
					bind:value={search}
					placeholder={isWholeCity ? 'Buscar em toda BH' : 'Buscar empresa ou serviço'}
					aria-label="Buscar empresa ou serviço"
					class="min-w-0 flex-1 rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-sm focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none"
				/>
				<div class="w-36 shrink-0 sm:w-64">
					<StreetCombobox
						streets={data.streets}
						bind:value={street}
						onselect={(chosen) => {
							selectedStreet = chosen;
							// Rua de fora da área: abre a cidade toda (a rua escolhida continua valendo).
							if (!isWholeCity && !data.streets.some((candidate) => candidate.name === chosen.name)) goto(`/?area=${WHOLE_CITY_SLUG}`);
						}}
						label="Buscar rua"
						placeholder="Rua"
						inputClass="w-full rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-sm focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none"
					/>
				</div>
			</div>

			{#if suggestedOccasion}
				<button
					type="button"
					onclick={() => {
						filter = suggestedOccasion;
						search = '';
					}}
					class="mt-2 rounded-full bg-pink-50 px-3 py-1.5 text-sm font-medium text-pink-700 hover:bg-pink-100"
				>
					{OCCASIONS[suggestedOccasion].emoji} Ver lugares: {OCCASIONS[suggestedOccasion].label.toLowerCase()}
				</button>
			{/if}

			<CategoryFilter places={categoryCounts} bind:filter {mood} />

			{#if visiblePlaces.length === 0 && !suggestedOccasion}
				<p class="mt-2 text-sm text-gray-500">{emptyMessage}</p>
			{/if}
		</div>
		</div>
	</header>

	<nav aria-label="Mais" class="absolute bottom-6 left-3 z-[1000] flex gap-2">
		{#each [{ href: area ? areaPath(area.slug) : '/lugares', label: '📋 Lugares' }, { href: '/sobre', label: 'ℹ️ Sobre' }, { href: '/contato', label: '💬 Fale conosco' }] as link (link.label)}
			<a
				href={link.href}
				class="rounded-full bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-lg ring-1 ring-black/5 hover:bg-gray-50"
			>
				{link.label}
			</a>
		{/each}
	</nav>

	{#if placePanel}
		<aside
			aria-label="Sugerir ponto"
			class="absolute inset-x-0 bottom-0 z-[1100] max-h-[85dvh] overflow-y-auto rounded-t-2xl bg-white p-4 shadow-2xl sm:inset-x-auto sm:top-3 sm:right-3 sm:bottom-3 sm:max-h-none sm:w-96 sm:rounded-2xl"
		>
			<PlacePanel {places} streets={data.streets} areas={data.areas} defaultArea={area?.name ?? ''} bind:panel={placePanel} onclose={() => (placePanel = null)} />
		</aside>
	{/if}
</div>
