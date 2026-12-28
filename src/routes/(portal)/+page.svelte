<script lang="ts">
	import Art from '$lib/illustrations/Art.svelte';
	import ArtLabel from '$lib/illustrations/ArtLabel.svelte';
	import { untrack } from 'svelte';
	import { fade } from 'svelte/transition';
	import { afterNavigate, goto, replaceState } from '$app/navigation';
	import { page } from '$app/state';
	import type { AreaOutline } from '$lib/types/portal/areas';
	import type { Place, PlaceDot, PlaceFilter } from '$lib/types/portal/places';
	import type { Street } from '$lib/types/portal/streets';
	import { AREA_KINDS, DEFAULT_AREA, WHOLE_CITY_NAME, WHOLE_CITY_SLUG, inArea } from '$lib/utils/portal/areas';
	import { isOnStreet, matchesSearch, normalizeText } from '$lib/utils/portal/places';
	import { isInsideRings } from '$lib/utils/portal/geo';
	import { EVENT_THEMES, findEventTheme, isEventTheme } from '$lib/utils/portal/eventThemes';
	import { festiveSeason, moodFor } from '$lib/utils/portal/moods';
	import { findPlaceType } from '$lib/utils/portal/placeTypes';
	import { areaPath, muralPath } from '$lib/utils/portal/seo';
	import type { PageProps } from './$types';
	import AreaPicker from './(components)/AreaPicker.svelte';
	import BrandMark from './(components)/BrandMark.svelte';
	import SantaHat from './(components)/SantaHat.svelte';
	import SeasonFinger from '$lib/components/SeasonFinger.svelte';
	import ChristmasTree from './(components)/ChristmasTree.svelte';
	import ChampagnePop from '$lib/components/newyear/ChampagnePop.svelte';
	import ChampagneToast from '$lib/components/newyear/ChampagneToast.svelte';
	import Fireworks from '$lib/components/newyear/Fireworks.svelte';
	import CategoryFilter from './(components)/CategoryFilter.svelte';
	import { OCCASIONS, matchesPlaceFilter, occasionFromSearch, placeOccasions } from '$lib/utils/portal/occasions';
	import PlacePanel, { type PlacePanelState } from './(components)/PlacePanel.svelte';
	import PageMeta from './(components)/PageMeta.svelte';
	import PlacesMap, { type MapView } from './(components)/PlacesMap.svelte';
	import PlaceSheet from './(components)/PlaceSheet.svelte';
	import StreetCombobox from './(components)/StreetCombobox.svelte';
	import MobileTabBar from '$lib/components/MobileTabBar.svelte';
	import { track } from '$lib/analytics/posthog';

	let { data }: PageProps = $props();
	let street = $state('');
	let selectedStreet = $state<Street | null>(null);
	// Começa desmarcado: o mapa abre limpo, só com os contornos, até escolher uma categoria ou buscar.
	// ?filtro=para-date ou ?filtro=corrida (links das páginas por tipo): abre já com o filtro marcado.
	// ?lugar=id: abre na categoria do lugar, para o ponto dele aparecer.
	let filter = $state<PlaceFilter>(findPlaceType(page.url.searchParams.get('filtro'))?.filter ?? findEventTheme(page.url.searchParams.get('filtro')) ?? (page.data.focusPlace as Place | null | undefined)?.category ?? 'none');
	let search = $state('');
	let placePanel = $state<PlacePanelState | null>(null);
	// Celular: ponto tocado (painel de baixo) e caixa do topo encolhida ao arrastar o mapa.
	let selectedPlace = $state<Place | null>(null);
	let compact = $state(false);
	// Dica dos filtros a cada carga do mapa (nada vem marcado), até a pessoa tocar em algum filtro.
	// Celular: o botão "Filtros" (no lugar do "Todos") brilha em neon e o dedo da época toca nele, sem prazo.
	// Computador: o dedo toca no "Todos" por 10 s.
	let filterHint = $state(true);
	const stopFilterHint = () => (filterHint = false);
	$effect(() => {
		if (!matchMedia('(min-width: 640px)').matches) return;
		const timer = setTimeout(stopFilterHint, 10_000);
		return () => clearTimeout(timer);
	});
	// Clima do filtro marcado (date, noite, crianças, categoria): cor e emojis da caixa do topo.
	// Posições dos emojis: na borda direita e embaixo, longe do nome do bairro.
	const mood = $derived(moodFor(filter));
	const season = festiveSeason(new Date());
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

	// O + da barra de baixo nas outras páginas chega aqui com ?sugerir=1: abre o formulário e limpa o endereço.
	// Na primeira carga o roteador só fica pronto depois do afterNavigate: a limpeza do endereço espera um instante.
	afterNavigate(() => {
		if (!page.url.searchParams.has('sugerir')) return;
		placePanel = { mode: 'new', place: null };
		track('place_suggestion_opened', { mode: 'new', source: 'url' });
		const url = new URL(page.url);
		url.searchParams.delete('sugerir');
		setTimeout(() => replaceState(url, {}));
	});

	// Cidade toda: contornos das áreas e bolinhas dos pontos, buscados no navegador (cache de 10 min a 1 h).
	let outlines = $state.raw<AreaOutline[]>([]);
	let cityDots = $state.raw<PlaceDot[]>([]);
	$effect(() => {
		if (!isWholeCity) return;
		const controller = new AbortController();
		async function load<T>(path: string, done: (value: T) => void) {
			try {
				const response = await fetch(path, { signal: controller.signal });
				if (response.ok) done(await response.json());
			} catch {
				// Cancelado (saiu da cidade toda) ou sem conexão: o mapa fica sem essa camada.
			}
		}
		load<AreaOutline[]>('/api/portal/areas?outlines=1', (value) => (outlines = value));
		load<PlaceDot[]>('/api/portal/places?dots=1', (value) => (cityDots = value));
		return () => controller.abort();
	});

	// Agenda de eventos do topo: a da área aberta; na cidade toda, a da área onde a pessoa está (se liberou a localização).
	let userPoint = $state<[number, number] | null>(null);
	const userArea = $derived(userPoint ? outlines.find((outline) => isInsideRings(userPoint!, outline.rings)) : undefined);
	const agenda = $derived(
		!isWholeCity
			? { slug: data.slug, label: inArea(areaName), nearby: false }
			: userArea
				? { slug: userArea.slug, label: inArea(userArea.name), nearby: true }
				: { slug: WHOLE_CITY_SLUG, label: 'em BH', nearby: false }
	);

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
	const loadedPlaces = $derived(isWholeCity ? (citySearch ? searchResults : viewPlaces) : data.places);
	// O lugar do link entra mesmo na cidade toda, onde os pontos só carregam conforme o mapa mexe.
	const places = $derived(
		data.focusPlace && !loadedPlaces.some((place) => place.id === data.focusPlace!.id) && !citySearch
			? [...loadedPlaces, data.focusPlace]
			: loadedPlaces
	);
	const matchingPlaces = $derived(
		places.filter((place) => isOnStreet(place, street) && (citySearch || matchesSearch(place, search)))
	);
	// Buscando (nome ou rua) com tudo desmarcado, mostra os resultados de todas as categorias.
	const shownFilter = $derived<PlaceFilter>(filter === 'none' && (search.trim() || street) ? 'all' : filter);
	const visiblePlaces = $derived(
		matchingPlaces.filter((place) => matchesPlaceFilter({ category: place.category, occasions: placeOccasions(place) }, shownFilter))
	);
	// 🏃 Corrida / 🎄 Natal / 🥂 Réveillon: os alfinetes dos eventos do tema (a busca filtra pelo nome ou local). O Réveillon
	// mostra também os lugares para ver a virada (visiblePlaces).
	const eventTheme = $derived(isEventTheme(filter) ? filter : null);
	const visibleEvents = $derived.by(() => {
		if (!eventTheme) return [];
		const query = normalizeText(search.trim());
		return data.mapEvents.filter(
			(event) => event.themes.includes(eventTheme) && (!query || normalizeText(`${event.title} ${event.location ?? ''}`).includes(query))
		);
	});
	// Cidade toda com o mapa afastado: todos os pontos como bolinhas (respeitando o filtro de categoria).
	const showDots = $derived(isWholeCity && !zoomedIn && !citySearch && !focusedStreet);
	const dots = $derived<PlaceDot[]>(
		showDots ? cityDots.filter(([, , category, occasions = []]) => matchesPlaceFilter({ category, occasions }, filter)) : []
	);
	const categoryCounts = $derived(
		showDots
			? cityDots.map(([, , category, occasions = []]) => ({ category, occasions }))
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
		const points = outlines.flatMap((outline) => outline.rings.flat());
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
		if (visibleEvents.length) return visibleEvents.map((event): [number, number] => [event.latitude, event.longitude]);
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

	function chooseArea(slug: string, source: 'picker' | 'map_outline' = 'picker') {
		track('area_changed', { area: slug, previous_area: data.slug, source, page: 'map' });
		goto(slug === DEFAULT_AREA ? '/' : `/?area=${slug}`);
	}

	// PostHog: filtro trocado (qualquer origem: botões, sugestão de ocasião, tirar a marcação).
	let trackedFilter = untrack(() => filter);
	$effect(() => {
		if (filter === trackedFilter) return;
		track('map_filter_changed', { filter, previous_filter: trackedFilter, area: untrack(() => data.slug) });
		trackedFilter = filter;
	});

	// PostHog: busca contada quando a pessoa para de digitar (não a cada letra), com quantos lugares achou.
	const SEARCH_TRACK_DELAY_MS = 1_500;
	let trackedSearch = '';
	$effect(() => {
		const query = search.trim();
		if (query.length < MIN_CITY_SEARCH_LENGTH || query === trackedSearch) return;
		const timer = setTimeout(() => {
			trackedSearch = query;
			track('map_searched', { query, results_count: visiblePlaces.length, area: data.slug, whole_city: isWholeCity });
		}, SEARCH_TRACK_DELAY_MS);
		return () => clearTimeout(timer);
	});

	function openSuggestion(source: 'header_button' | 'tab_bar' | 'popup' | 'sheet', place: Place | null = null) {
		placePanel = { mode: place ? 'edit' : 'new', place };
		track('place_suggestion_opened', { mode: place ? 'edit' : 'new', source, place_id: place?.id });
	}

	const emptyMessage = $derived.by(() => {
		if (eventTheme) return `Nenhum evento de ${EVENT_THEMES[eventTheme].label.toLowerCase()} ${area ? inArea(area.name) : 'em BH'} de hoje em diante${search.trim() ? ' com essa busca' : ''}.`;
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

<svelte:window
	onkeydown={(event) => {
		if (event.key !== 'Escape') return;
		if (selectedPlace && !placePanel) track('map_sheet_closed', { method: 'escape' });
		placePanel = null;
		selectedPlace = null;
	}}
/>

<!-- Celular: mapa em cima e a barra de navegação embaixo (fora do mapa, para não cobrir o + e − do zoom). -->
<div class="flex h-dvh w-full flex-col">
<div class="relative min-h-0 w-full flex-1">
	<PlacesMap
		areas={isWholeCity ? outlines : area ? [area] : []}
		onareaclick={isWholeCity ? (slug) => chooseArea(slug, 'map_outline') : undefined}
		{visiblePlaces}
		{visibleEvents}
		{eventTheme}
		{dots}
		{frame}
		{home}
		topPadding={headerHeight}
		onsuggestedit={(place) => openSuggestion('popup', place)}
		onplaceselect={(place) => {
			if (!place && selectedPlace && !placePanel) track('map_sheet_closed', { method: 'map_click' });
			selectedPlace = place;
			if (place) compact = true;
		}}
		ondragstart={() => (compact = true)}
		onuserlocated={(point) => (userPoint = point)}
		focusPlace={data.focusPlace}
		pickedPoint={placePanel?.mode === 'new' ? (placePanel.location ?? null) : null}
		onpickpoint={(location, method) => {
			if (placePanel?.mode !== 'new') track('place_suggestion_opened', { mode: 'new', source: 'long_press' });
			track('map_point_picked', { method });
			placePanel = { mode: 'new', place: null, location };
		}}
		onviewchange={(view) => (mapView = view)}
	/>

	<!-- Réveillon: fogos e confete sobre o mapa ao abrir (uma vez por visita). -->
	{#if season === 'newYear'}<Fireworks />{/if}

	<header class="pointer-events-none absolute inset-x-0 top-0 z-[1000] p-3">
		<div class="relative mx-auto max-w-3xl">
		<!-- Encolhida no celular, a caixa só tem o nome e a busca: a touca cobriria o nome. -->
		{#if season === 'christmas'}<div class={[compact && 'max-sm:hidden']}><SantaHat /></div>{/if}
		<!-- Tocar em qualquer parte da caixa encolhida abre ela de novo (os controles de dentro continuam funcionando). -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			bind:clientHeight={headerHeight}
			style:background={mood?.card}
			onfocusin={() => (compact = false)}
			onpointerdown={() => (compact = false)}
			class="pointer-events-auto relative isolate rounded-2xl bg-white/95 p-3 shadow-xl ring-1 shadow-gray-900/10 ring-gray-900/5 backdrop-blur sm:p-4"
		>
			{#if season}<div class={[compact && 'max-sm:hidden']}>{#if season === 'christmas'}<ChristmasTree />{:else}<ChristmasTree><ChampagneToast /></ChristmasTree>{/if}</div>{/if}
			{#if mood}
				<!-- Enfeite do filtro: atrás do conteúdo (isolate + -z-10), sem receber cliques nem ser lido. -->
				{#key filter}
					<div aria-hidden="true" class="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-2xl" in:fade={{ duration: 300 }}>
						{#each mood.emojis as emoji, index (index)}
							<span class="absolute text-2xl opacity-40 select-none sm:text-3xl" style={EMOJI_SPOTS[index % EMOJI_SPOTS.length]}><Art {emoji} class="block h-[1em] w-[1em]" /></span>
						{/each}
					</div>
				{/key}
			{/if}
			<div class="flex items-start justify-between gap-3">
				<div class="min-w-0 flex-1">
					<!-- Slogan ao lado da marca. -->
					<div class={['flex flex-wrap items-center gap-x-1.5', compact && 'max-sm:hidden']}>
						<BrandMark hat={season === 'newYear'} />
						<span class="text-[11px] leading-tight font-medium text-gray-500 italic sm:text-sm">Sua região, seus eventos, seus lugares</span>
					</div>
					<div class={['sm:mt-2', !compact && 'mt-1']}>
						<AreaPicker areas={data.areas} value={data.slug} onchoose={chooseArea} buttonClass="text-2xl sm:text-4xl" />
					</div>
					<!-- No celular, na cidade toda, a frase sai (o botão da agenda já diz que é de eventos) e a linha só aparece com o "voltar para". -->
					<p class={['mt-1 text-sm text-gray-500', (compact || (isWholeCity && !lastArea)) && 'max-sm:hidden']}>
						{#if area}
							<span class="font-semibold" style:color={AREA_KINDS[area.kind].color}>{AREA_KINDS[area.kind].label}</span>
							{area.regional ? `na ${area.regional.startsWith('Regional') ? area.regional : `Regional ${area.regional}`}` : 'em Belo Horizonte'}
						{:else}
							<span class="font-medium text-gray-700 max-sm:hidden">Eventos e lugares perto de você</span>
						{/if}
						{#if !isWholeCity || lastArea}
							<span aria-hidden="true" class={[isWholeCity && 'max-sm:hidden']}>—</span>
							<a
								href={isWholeCity && lastArea ? `/?area=${lastArea.slug}` : '/'}
								class="font-medium text-indigo-600 hover:underline"
							>
								{isWholeCity && lastArea ? `voltar para ${lastArea.name}` : 'ver toda BH'}
							</a>
						{/if}
					</p>
				</div>

				<div class="flex shrink-0 flex-col items-center gap-1">
				<!-- No app instalado, Mural e Sugerir ficam na barra de baixo. -->
				<div class="flex gap-2 max-sm:app:hidden">
					<a
						href={muralPath(data.slug)}
						aria-label="Mural de eventos"
						class="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-sm font-semibold text-gray-700 hover:bg-gray-100"
					>
						<Art emoji="📅" /><span class="hidden sm:inline"> Eventos</span>
					</a>
					<button
						type="button"
						onclick={() => openSuggestion('header_button')}
						aria-label="Sugerir ponto"
						class="rounded-full bg-magenta px-3 py-1.5 text-sm font-semibold text-white hover:brightness-110"
					>
						<span aria-hidden="true" class="font-bold">+</span> <span class="max-[380px]:hidden sm:hidden">Ponto</span><span class="hidden sm:inline">Sugerir ponto</span>
					</button>
				</div>
				<!-- Réveillon: espumante estourando embaixo dos botões, no espaço dele (não cobre o nome, o "voltar para"
				     nem os atalhos, qualquer que seja o tamanho do nome da área). Só em telas largas. -->
				{#if season === 'newYear'}<div aria-hidden="true" class="pointer-events-none hidden h-16 w-20 md:block"><ChampagnePop /></div>{/if}
				</div>
			</div>

			<!-- Fora da coluna do nome: com a largura toda da caixa, o texto não é cortado ao lado dos botões. -->
			<a
				href={muralPath(agenda.slug)}
				onclick={() => track('map_agenda_clicked', { area: data.slug, agenda: agenda.slug, nearby: agenda.nearby })}
				class={['mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-sm font-semibold text-indigo-700 hover:bg-indigo-100', compact && 'max-sm:hidden']}
			>
				<Art emoji="📅" />
				<!-- Celular: texto curto e fixo, que cabe numa linha (o link continua indo para a agenda da área ou de onde a pessoa está). -->
				<span class="sm:hidden">Eventos na sua região</span>
				<span class="truncate max-sm:hidden">Agenda de eventos {agenda.label}{agenda.nearby ? ', perto de você' : ''}</span>
				<span aria-hidden="true">→</span>
			</a>
			<!-- Época do Réveillon (26/12 a 06/01): atalho para a página da virada. -->
			{#if season === 'newYear'}
				<a
					href="/reveillon"
					onclick={() => track('reveillon_link_clicked', { surface: 'map' })}
					class={['mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-sm font-semibold text-amber-800 hover:bg-amber-200', compact && 'max-sm:hidden']}
				>
					<Art emoji="🥂" /> Réveillon em BH <span aria-hidden="true">→</span>
				</a>
			{/if}

			<div class="mt-2 flex gap-2 sm:mt-3">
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
							const outside = !isWholeCity && !data.streets.some((candidate) => candidate.name === chosen.name);
							track('map_street_selected', { street: chosen.name, outside_area: outside, area: data.slug });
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
						track('map_occasion_suggestion_clicked', { occasion: suggestedOccasion, query: search.trim() });
						filter = suggestedOccasion;
						search = '';
					}}
					class="mt-2 rounded-full bg-pink-50 px-3 py-1.5 text-sm font-medium text-pink-700 hover:bg-pink-100"
				>
					<Art emoji={OCCASIONS[suggestedOccasion].emoji} /> Ver lugares: {OCCASIONS[suggestedOccasion].label.toLowerCase()}
				</button>
			{/if}

			<!-- Tocar na fileira encerra a dica. -->
			<div class={['relative', compact && 'max-sm:hidden']} onpointerdowncapture={stopFilterHint}>
				<CategoryFilter
					places={categoryCounts}
					events={data.mapEvents}
					bind:filter
					{mood}
					blinkAll={shownFilter === 'none' && filterHint}
					allHint={shownFilter === 'none' && filterHint && !compact ? tapFinger : undefined}
					filtersHint={shownFilter === 'none' && filterHint && !compact ? mobileTapFinger : undefined}
				/>
			</div>

			<!-- Celular: o dedo toca no botão "Filtros". -->
			{#snippet mobileTapFinger()}
				<span aria-hidden="true" class="tap-finger pointer-events-none absolute top-full left-1/2 -mt-4 -ml-3 select-none sm:hidden" out:fade={{ duration: 300 }}>
					<SeasonFinger />
				</span>
			{/snippet}

			<!-- Computador: o dedo toca no "Todos" (desenhado dentro do botão, onde quer que ele esteja na fileira). -->
			{#snippet tapFinger()}
				<span aria-hidden="true" class="tap-finger pointer-events-none absolute top-full left-1/2 -mt-4 -ml-3 select-none max-sm:hidden" out:fade={{ duration: 300 }}>
					<SeasonFinger />
				</span>
			{/snippet}


			{#if visiblePlaces.length === 0 && visibleEvents.length === 0 && !suggestedOccasion}
				{#if shownFilter === 'none' && filterHint && !compact}
					<p class="mt-2 text-sm text-gray-500 sm:hidden" out:fade={{ duration: 400 }}>
						Toque em Filtros para ver todas as categorias e escolha uma para ver os pontos no mapa.
					</p>
				{/if}
				<!-- No celular, a instrução inicial ocupa espaço demais; os outros avisos continuam. -->
				<p class={['mt-2 text-sm text-gray-500', (compact || shownFilter === 'none') && 'max-sm:hidden']}>{emptyMessage}</p>
			{/if}
		</div>
		</div>
	</header>

	<nav aria-label="Mais" class="absolute bottom-6 left-3 z-[1000] flex gap-1.5 max-sm:app:hidden sm:gap-2">
		{#each [{ href: area ? areaPath(area.slug) : '/lugares', label: '📋 Lugares' }, { href: '/sobre', label: 'ℹ️ Sobre' }, { href: '/contato', label: '💬 Fale conosco' }] as link (link.label)}
			<a
				href={link.href}
				class="rounded-full bg-white px-3 py-1.5 text-xs font-medium text-gray-700 shadow-lg ring-1 ring-black/5 hover:bg-gray-50 sm:px-4 sm:py-2 sm:text-sm"
			>
				<ArtLabel label={link.label} />
			</a>
		{/each}
	</nav>

	{#if selectedPlace && !placePanel}
		<PlaceSheet
			place={selectedPlace}
			onclose={(method) => {
				track('map_sheet_closed', { method });
				selectedPlace = null;
			}}
			onsuggestedit={(place) => {
				selectedPlace = null;
				openSuggestion('sheet', place);
			}}
		/>
	{/if}

	{#if placePanel}
		<aside
			aria-label="Sugerir ponto"
			class="absolute inset-x-0 bottom-0 z-[1100] max-h-[85dvh] overflow-y-auto rounded-t-2xl bg-white p-4 shadow-2xl sm:inset-x-auto sm:top-3 sm:right-3 sm:bottom-3 sm:max-h-none sm:w-96 sm:rounded-2xl"
		>
			<PlacePanel {places} streets={data.streets} areas={data.areas} defaultArea={area?.name ?? ''} bind:panel={placePanel} onclose={() => (placePanel = null)} />
		</aside>
	{/if}

</div>

<MobileTabBar
	area={data.slug}
	onsuggest={() => {
		selectedPlace = null;
		openSuggestion('tab_bar');
	}}
/>
</div>

<style>
	/* Dedo que toca no "Todos" (computador) ou no "Filtros" (celular): sobe, aperta e volta. */
	.tap-finger {
		animation: tap-finger 1.4s ease-in-out infinite;
		filter: drop-shadow(0 2px 3px rgb(0 0 0 / 0.25));
	}

	@keyframes tap-finger {
		0%,
		100% {
			transform: translateY(6px) scale(1);
		}
		45% {
			transform: translateY(-4px) scale(1);
		}
		55% {
			transform: translateY(-4px) scale(0.85);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tap-finger {
			animation: none;
		}
	}
</style>
