<script lang="ts">
	import 'leaflet/dist/leaflet.css';
	import type * as Leaflet from 'leaflet';
	import { onMount, untrack } from 'svelte';
	import type { AreaOutline } from '$lib/types/portal/areas';
	import type { Category, MapPoint, Place, PlaceDot } from '$lib/types/portal/places';
	import { AREA_KINDS } from '$lib/utils/portal/areas';
	import { CATEGORIES, directionsLink, whatsappLink } from '$lib/utils/portal/places';
	import { placePath } from '$lib/utils/portal/seo';

	export interface MapView {
		south: number;
		west: number;
		north: number;
		east: number;
		zoom: number;
	}

	interface Props {
		/** Contornos desenhados: a área escolhida (destacada) ou, na cidade toda, todas elas. */
		areas: AreaOutline[];
		/** Com isso, os contornos ficam clicáveis (cidade toda: clicar abre a área). */
		onareaclick?: (slug: string) => void;
		visiblePlaces: Place[];
		/** Cidade toda, mapa afastado: bolinhas coloridas no lugar dos ícones (milhares de ícones travariam). */
		dots?: PlaceDot[];
		/** Pontos que o mapa enquadra; muda o conteúdo = enquadra de novo. */
		frame: [number, number][];
		/** Centro da área e até onde a localização da pessoa ainda conta como "perto". */
		home: { center: [number, number]; radiusMeters: number };
		/** Altura do cabeçalho que fica por cima do mapa, para os pontos não ficarem escondidos atrás dele. */
		topPadding: number;
		onsuggestedit: (place: Place) => void;
		/** Local escolhido para um ponto novo: aparece como pino arrastável. */
		pickedPoint: MapPoint | null;
		onpickpoint: (point: MapPoint) => void;
		/** Mapa parou de mexer: a cidade toda carrega os pontos da região visível. */
		onviewchange?: (view: MapView) => void;
	}

	let { areas, onareaclick, visiblePlaces, dots = [], frame, home, topPadding, onsuggestedit, pickedPoint, onpickpoint, onviewchange }: Props = $props();

	const FALLBACK_ZOOM = 16;
	const MAX_FIT_ZOOM = 17;
	const FOCUS_ZOOM = 18;
	const EDGE_PADDING = 40;
	const USER_ZOOM = 17;
	const LOCATION_TIMEOUT_MS = 10_000;
	const LOCATION_MAX_AGE_MS = 5 * 60 * 1000;
	const USER_COLOR = '#2563eb';
	// ~10 cm: mais casas decimais só deixam o email ilegível.
	const COORDINATE_DECIMALS = 6;

	let mapElement: HTMLDivElement;
	let map = $state.raw<Leaflet.Map>();
	let leaflet = $state.raw<typeof Leaflet>();
	// Um canvas só para contornos e bolinhas: com dois, o de cima engoliria os cliques nos contornos.
	let canvas = $state.raw<Leaflet.Canvas>();
	// Fora do estado reativo: só cache. Marcador criado uma vez por ponto e reaproveitado ao voltar.
	const markersById = new Map<string, Leaflet.Marker>();
	const placesById = new Map<string, Place>();

	$effect(() => {
		if (!map || !leaflet) return;
		const L = leaflet;
		const leafletMap = map;
		const visibleIds = new Set<string>();
		for (const place of visiblePlaces) {
			visibleIds.add(place.id);
			placesById.set(place.id, place);
			let marker = markersById.get(place.id);
			if (!marker) {
				const created = L.marker([place.latitude, place.longitude], { icon: pin(L, place.category), title: place.name })
					// autoPan desligado: o flyTo já centraliza o ponto e os dois movimentos brigam.
					.bindPopup(() => popup(placesById.get(place.id) ?? place), { autoPan: false })
					.on('click', () => focus(leafletMap, created.getLatLng(), Math.max(leafletMap.getZoom(), FOCUS_ZOOM)));
				marker = created;
				markersById.set(place.id, marker);
			}
			marker.addTo(leafletMap);
		}
		for (const [id, marker] of markersById) if (!visibleIds.has(id)) marker.remove();
	});

	$effect(() => {
		if (!map || !leaflet || !pickedPoint) return;
		const marker = leaflet
			.marker([pickedPoint.latitude, pickedPoint.longitude], {
				icon: leaflet.divIcon({
					className: '',
					html: '<div class="text-4xl drop-shadow-md">📍</div>',
					iconSize: [36, 36],
					iconAnchor: [11, 34]
				}),
				draggable: true,
				title: 'Local do novo ponto (arraste para ajustar)',
				zIndexOffset: 1000
			})
			.on('dragend', () => pick(marker.getLatLng()))
			.addTo(map);
		// Marcado pelo GPS fora da área visível: leva o mapa até o pino.
		if (!map.getBounds().contains(marker.getLatLng())) map.panTo(marker.getLatLng());
		return () => marker.remove();
	});

	function pick({ lat, lng }: Leaflet.LatLng) {
		const round = (value: number) => Number(value.toFixed(COORDINATE_DECIMALS));
		onpickpoint({ latitude: round(lat), longitude: round(lng) });
	}

	// Uma área escolhida: contorno forte. Cidade toda: bairros discretos, comunidades em laranja por cima
	// e aglomerados só com a borda tracejada (o clique no meio cai na vila de dentro).
	function areaStyle(area: AreaOutline, highlighted: boolean): Leaflet.PolylineOptions {
		const color = AREA_KINDS[area.kind].color;
		if (highlighted) return { color, weight: 3, opacity: 0.85, fillColor: color, fillOpacity: 0.08 };
		if (area.kind === 'aglomerado') return { color, weight: 3, opacity: 0.9, dashArray: '6 6', fill: false };
		if (area.kind === 'comunidade') return { color, weight: 1.5, opacity: 0.8, fillColor: color, fillOpacity: 0.25 };
		return { color, weight: 1, opacity: 0.35, fillColor: color, fillOpacity: 0.03 };
	}

	const KIND_LAYER_ORDER = ['bairro', 'comunidade', 'aglomerado'];

	$effect(() => {
		if (!map || !leaflet || !canvas) return;
		const L = leaflet;
		const leafletMap = map;
		const clickable = untrack(() => onareaclick);
		// Canvas: centenas de polígonos em SVG deixam o mapa lento no celular.
		const renderer = canvas;
		const highlighted = areas.length === 1;
		const sorted = [...areas].sort((a, b) => KIND_LAYER_ORDER.indexOf(a.kind) - KIND_LAYER_ORDER.indexOf(b.kind));
		const layers = sorted.map((area) => {
			// Cada anel vira um polígono próprio (MultiPolygon): passar todos juntos faria os demais virarem buracos.
			const layer = L.polygon(
				area.rings.map((ring) => [ring]),
				{ ...areaStyle(area, highlighted), renderer, interactive: Boolean(clickable) }
			);
			if (clickable) {
				layer.bindTooltip(`${area.name} · ${AREA_KINDS[area.kind].label}`, { sticky: true });
				layer.on('click', () => clickable(area.slug));
			}
			return layer.addTo(leafletMap);
		});
		return () => layers.forEach((layer) => layer.remove());
	});

	// Clicar numa bolinha aproxima nela; perto o bastante, a página troca as bolinhas pelos ícones.
	$effect(() => {
		if (!map || !leaflet || !canvas || !dots.length) return;
		const L = leaflet;
		const leafletMap = map;
		const renderer = canvas;
		const layer = L.layerGroup(
			dots.map(([latitude, longitude, category]) =>
				L.circleMarker([latitude, longitude], {
					renderer,
					radius: 4,
					weight: 1,
					color: '#fff',
					fillColor: CATEGORIES[category].color,
					fillOpacity: 0.9
				}).on('click', (event) => {
					L.DomEvent.stopPropagation(event);
					focus(leafletMap, event.latlng, USER_ZOOM);
				})
			)
		).addTo(leafletMap);
		return () => layer.remove();
	});

	// Ao filtrar (busca, rua, categoria ou área), o mapa enquadra o que sobrou, ou a rua escolhida.
	// Mesmo enquadramento de antes não move o mapa (senão cada ponto carregado puxaria a tela de volta).
	let lastFrameKey = '';
	$effect(() => {
		if (!map || !frame.length) return;
		const key = JSON.stringify(frame);
		if (key === lastFrameKey) return;
		lastFrameKey = key;
		const headerHeight = untrack(() => topPadding);
		map.fitBounds(
			frame,
			{
				paddingTopLeft: [EDGE_PADDING, headerHeight + EDGE_PADDING],
				paddingBottomRight: [EDGE_PADDING, EDGE_PADDING],
				maxZoom: MAX_FIT_ZOOM
			}
		);
	});

	onMount(() => {
		let destroyed = false;
		let instance: Leaflet.Map | undefined;

		(async () => {
			// Leaflet usa `window`, então só pode ser carregado no navegador.
			const L = await import('leaflet');
			if (destroyed) return;

			// zoomSnap fracionado: com zoom inteiro o enquadramento do bairro ficava longe demais.
			const leafletMap = L.map(mapElement, { zoomControl: false, zoomSnap: 0.25 }).setView(home.center, FALLBACK_ZOOM);
			instance = leafletMap;
			L.control.zoom({ position: 'bottomright' }).addTo(leafletMap);
			L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
				maxZoom: 19,
				attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
			}).addTo(leafletMap);

			// Botão direito no computador; no celular o Leaflet transforma "segurar o dedo" em contextmenu.
			leafletMap.on('contextmenu', (event) => pick(event.latlng));

			const reportView = () => {
				const bounds = leafletMap.getBounds();
				onviewchange?.({ south: bounds.getSouth(), west: bounds.getWest(), north: bounds.getNorth(), east: bounds.getEast(), zoom: leafletMap.getZoom() });
			};
			leafletMap.on('moveend', reportView);

			canvas = L.canvas({ padding: 0.5 });
			leaflet = L;
			map = leafletMap;
			reportView();
			locateUser(L, leafletMap, () => destroyed);
		})();

		return () => {
			destroyed = true;
			instance?.remove();
		};
	});

	// Centraliza o ponto na área visível abaixo do cabeçalho, para o popup não ficar escondido atrás dele.
	function focus(leafletMap: Leaflet.Map, position: Leaflet.LatLng, zoom: number) {
		const markerPoint = leafletMap.project(position, zoom);
		leafletMap.flyTo(leafletMap.unproject(markerPoint.subtract([0, topPadding / 2]), zoom), zoom);
	}

	// Se a pessoa permitir e estiver perto da área, o mapa começa nela; senão fica no enquadramento da área.
	function locateUser(L: typeof Leaflet, leafletMap: Leaflet.Map, isDestroyed: () => boolean) {
		if (!navigator.geolocation) return;

		navigator.geolocation.getCurrentPosition(
			({ coords }) => {
				if (isDestroyed()) return;
				const position = L.latLng(coords.latitude, coords.longitude);
				L.circleMarker(position, { radius: 8, color: '#fff', weight: 3, fillColor: USER_COLOR, fillOpacity: 1 })
					.bindTooltip('Você está aqui')
					.addTo(leafletMap);

				// Longe da área: centralizar na pessoa mostraria um mapa sem nada da área escolhida.
				if (position.distanceTo(L.latLng(home.center)) > home.radiusMeters) return;
				focus(leafletMap, position, USER_ZOOM);
			},
			() => {}, // Sem permissão ou sem sinal: segue no enquadramento do bairro.
			{ timeout: LOCATION_TIMEOUT_MS, maximumAge: LOCATION_MAX_AGE_MS }
		);
	}

	function suggestEditFromPopup(event: MouseEvent) {
		const button = (event.target as HTMLElement).closest<HTMLElement>('[data-suggest-edit]');
		const place = button?.dataset.suggestEdit && placesById.get(button.dataset.suggestEdit);
		if (!place) return;
		map?.closePopup();
		onsuggestedit(place);
	}

	function pin(L: typeof Leaflet, category: Category) {
		const { color, emoji } = CATEGORIES[category];
		return L.divIcon({
			className: '',
			html: `<div class="flex h-9 w-9 items-center justify-center rounded-full border-2 border-white text-lg shadow-md" style="background:${color}">${emoji}</div>`,
			iconSize: [36, 36],
			iconAnchor: [18, 18],
			popupAnchor: [0, -18]
		});
	}

	const escapeHtml = (text: string) =>
		text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

	function popup(place: Place) {
		const { color, emoji, label } = CATEGORIES[place.category];
		const link = (href: string, text: string) =>
			`<a href="${escapeHtml(href)}" target="_blank" rel="noopener" class="font-medium text-indigo-600 hover:underline">${text}</a>`;

		return `
			<div class="space-y-1 text-sm">
				<div class="text-xs font-medium" style="color:${color}">${emoji} ${label}</div>
				<div class="text-base font-semibold text-gray-900">${escapeHtml(place.name)}</div>
				${place.description ? `<div class="text-gray-700">${escapeHtml(place.description)}</div>` : ''}
				${place.address ? `<div class="text-gray-500">${escapeHtml(place.address)}</div>` : ''}
				<div class="flex gap-4 pt-1">
					${place.phone ? link(`tel:${place.phone.replace(/[^\d+]/g, '')}`, 'Ligar') : ''}
					${place.whatsapp ? link(whatsappLink(place.whatsapp), 'WhatsApp') : ''}
					${link(directionsLink(place), 'Como chegar')}
					<a href="${escapeHtml(placePath(place))}" class="font-medium text-indigo-600 hover:underline">Ver página</a>
				</div>
				<button type="button" data-suggest-edit="${escapeHtml(place.id)}" class="pt-1 text-xs text-gray-500 underline hover:text-gray-800">
					Sugerir alteração
				</button>
			</div>`;
	}
</script>

<!-- O popup é HTML do Leaflet: o clique em "Sugerir alteração" é capturado aqui, por delegação. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div bind:this={mapElement} class="h-full w-full" onclick={suggestEditFromPopup}></div>
