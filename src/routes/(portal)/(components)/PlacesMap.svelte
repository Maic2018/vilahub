<script lang="ts">
	import 'leaflet/dist/leaflet.css';
	import type * as Leaflet from 'leaflet';
	import { onMount, untrack } from 'svelte';
	import type { AreaOutline } from '$lib/types/portal/areas';
	import type { MapEvent } from '$lib/types/portal/events';
	import type { Category, EventTheme, MapPoint, Place, PlaceDot } from '$lib/types/portal/places';
	import { artHtml } from '$lib/illustrations/art';
	import { dropPinUrl, roundPinUrl } from '$lib/illustrations/pins';
	import { EVENT_THEMES } from '$lib/utils/portal/eventThemes';
	import { formatEventDate } from '$lib/utils/portal/events';
	import { AREA_KINDS } from '$lib/utils/portal/areas';
	import { CATEGORIES, directionsLink, groupSameSpot, whatsappLink } from '$lib/utils/portal/places';
	import { eventPath, placePath } from '$lib/utils/portal/seo';
	import { eventShareText, shareLink, whatsappShareUrl } from '$lib/utils/portal/share';
	import { track, trackAttributesHtml } from '$lib/analytics/posthog';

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
		/** Filtro 🏃 Corrida / 🎄 Natal / 🥂 Réveillon: alfinetes dos eventos (vários no mesmo lugar = um alfinete com o número). */
		visibleEvents?: MapEvent[];
		/** Tema marcado: define o ícone e a cor dos alfinetes de evento. */
		eventTheme?: EventTheme | null;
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
		onpickpoint: (point: MapPoint, method: 'long_press' | 'drag') => void;
		/** Mapa parou de mexer: a cidade toda carrega os pontos da região visível. */
		onviewchange?: (view: MapView) => void;
		/** Celular: tocar num ponto abre o painel de baixo (com isso, o balãozinho do mapa não aparece). */
		onplaceselect?: (place: Place | null) => void;
		/** A pessoa arrastou o mapa (o celular encolhe a caixa do topo). */
		ondragstart?: () => void;
		/** A pessoa liberou a localização (ao abrir o mapa ou no botão "Onde estou"). */
		onuserlocated?: (point: [number, number]) => void;
		/** Lugar vindo do link da página dele: o mapa chega nele e já o deixa selecionado. */
		focusPlace?: Place | null;
	}

	let { areas, onareaclick, visiblePlaces, visibleEvents = [], eventTheme = null, dots = [], frame, home, topPadding, onsuggestedit, pickedPoint, onpickpoint, onviewchange, onplaceselect, ondragstart, onuserlocated, focusPlace = null }: Props = $props();

	const FALLBACK_ZOOM = 16;
	const MAX_FIT_ZOOM = 17;
	const FOCUS_ZOOM = 18;
	const EDGE_PADDING = 40;
	// Onde a pessoa está: zoom leve, para ver o entorno e não só a esquina (no celular a caixa do topo já toma metade da tela).
	const USER_ZOOM = 16;
	const USER_ZOOM_PHONE = 15;
	const PHONE_MAX_WIDTH = 640;
	const USER_DOT_FALLBACK_MS = 4000;
	// Parte da altura do mapa coberta pelo painel de baixo do celular (para centralizar o ponto acima dele).
	const SHEET_SHARE = 0.42;
	const isPhone = () => window.matchMedia(`(max-width: ${PHONE_MAX_WIDTH - 1}px)`).matches;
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
	// Vários lugares no mesmo prédio: um ícone com o número, que abre ("explode") ao clicar.
	const stacksByKey = new Map<string, Leaflet.Marker>();
	type Spider = { key: string; stack: Leaflet.Marker; members: Leaflet.Marker[]; legs: Leaflet.Polyline[] };
	let spider: Spider | null = null;

	const SPIDER_MIN_RADIUS = 52;
	const SPIDER_SPACING = 40; // px entre ícones abertos (o ícone tem 36)
	const SPIDER_CIRCLE_MAX = 8; // acima disso, espiral (círculo ficaria grande demais)

	function placeMarker(L: typeof Leaflet, leafletMap: Leaflet.Map, place: Place) {
		placesById.set(place.id, place);
		const existing = markersById.get(place.id);
		if (existing) return existing;
		const created = L.marker([place.latitude, place.longitude], { icon: pin(L, place.category), title: place.name, alt: place.name });
		const sheet = untrack(() => onplaceselect);
		if (sheet && isPhone()) {
			created.on('click', (event) => {
				L.DomEvent.stopPropagation(event);
				const current = placesById.get(place.id) ?? place;
				track('map_place_opened', { place_id: current.id, place_name: current.name, category: current.category, surface: 'map_sheet' });
				sheet(current);
				// Aberto do grupo: não mexe no mapa (fecharia o grupo aberto).
				if (!spider?.members.includes(created)) focus(leafletMap, created.getLatLng(), Math.max(leafletMap.getZoom(), FOCUS_ZOOM), true);
			});
		} else {
			// autoPan desligado: o flyTo já centraliza o ponto e os dois movimentos brigam.
			created.bindPopup(() => popup(placesById.get(place.id) ?? place), { autoPan: false }).on('click', () => {
				const current = placesById.get(place.id) ?? place;
				track('map_place_opened', { place_id: current.id, place_name: current.name, category: current.category, surface: 'map_popup' });
				// Aberto do grupo: só mostra o popup (mexer no mapa fecharia o grupo aberto).
				if (spider?.members.includes(created)) return;
				focus(leafletMap, created.getLatLng(), Math.max(leafletMap.getZoom(), FOCUS_ZOOM));
			});
		}
		markersById.set(place.id, created);
		return created;
	}

	/** Posições em volta do centro, em pixels: círculo para poucos, espiral para muitos. */
	function spiderOffsets(count: number): [number, number][] {
		if (count <= SPIDER_CIRCLE_MAX) {
			const radius = Math.max(SPIDER_MIN_RADIUS, (SPIDER_SPACING * count) / (2 * Math.PI));
			return Array.from({ length: count }, (_, index) => {
				const angle = (index / count) * 2 * Math.PI - Math.PI / 2;
				return [Math.cos(angle) * radius, Math.sin(angle) * radius];
			});
		}
		let angle = 0;
		let radius = SPIDER_MIN_RADIUS * 0.8;
		return Array.from({ length: count }, () => {
			angle += SPIDER_SPACING / radius;
			radius += (SPIDER_SPACING / (2 * Math.PI)) * (SPIDER_SPACING / radius);
			return [Math.cos(angle) * radius, Math.sin(angle) * radius];
		});
	}

	function collapse() {
		if (!spider) return;
		for (const marker of spider.members) {
			marker.closePopup();
			marker.remove();
		}
		for (const leg of spider.legs) leg.remove();
		spider.stack.setOpacity(1);
		spider = null;
	}

	function spiderfy(L: typeof Leaflet, leafletMap: Leaflet.Map, key: string, stack: Leaflet.Marker, group: Place[]) {
		collapse();
		const center = stack.getLatLng();
		const centerPoint = leafletMap.latLngToLayerPoint(center);
		const offsets = spiderOffsets(group.length);
		const opened: Spider = { key, stack, members: [], legs: [] };
		group.forEach((place, index) => {
			const position = leafletMap.layerPointToLatLng(centerPoint.add(offsets[index]));
			opened.legs.push(
				L.polyline([center, position], { color: '#1e1240', weight: 1.5, opacity: 0.45, interactive: false }).addTo(leafletMap)
			);
			opened.members.push(placeMarker(L, leafletMap, place).setLatLng(position).addTo(leafletMap));
		});
		stack.setOpacity(0.35);
		spider = opened;
	}

	const groups = $derived(groupSameSpot(visiblePlaces));
	const groupKey = (group: Place[]) => group.map((place) => place.id).join('|');

	// Só ficam no mapa os alfinetes da região visível e meia tela em volta (arrastar não mostra buracos):
	// cada um é uma camada que o celular move a cada quadro.
	const VIEW_PADDING = 0.5;

	function syncMarkers(L: typeof Leaflet, leafletMap: Leaflet.Map) {
		const bounds = leafletMap.getBounds().pad(VIEW_PADDING);
		const keep = new Set<Leaflet.Marker>();
		// Grupo aberto que continua na tela fica aberto (a cidade toda recarrega os pontos a cada movimento).
		if (spider && !groups.some((group) => group.length > 1 && groupKey(group) === spider?.key)) collapse();
		for (const group of groups) {
			if (group.length === 1) {
				const [place] = group;
				const position: [number, number] = [place.latitude, place.longitude];
				if (!bounds.contains(position) && !markersById.get(place.id)?.isPopupOpen()) continue;
				const marker = placeMarker(L, leafletMap, place);
				if (!leafletMap.hasLayer(marker)) marker.setLatLng(position).addTo(leafletMap);
				keep.add(marker);
				continue;
			}
			for (const place of group) placesById.set(place.id, place);
			const key = groupKey(group);
			const latitude = group.reduce((sum, place) => sum + place.latitude, 0) / group.length;
			const longitude = group.reduce((sum, place) => sum + place.longitude, 0) / group.length;
			if (!bounds.contains([latitude, longitude]) && spider?.key !== key) continue;
			let stack = stacksByKey.get(key);
			if (!stack) {
				const title = `${group.length} lugares neste endereço`;
				const created = L.marker([latitude, longitude], { icon: stackPin(L, group), title });
				created.on('click', (event) => {
					L.DomEvent.stopPropagation(event);
					if (spider?.key === key) return collapse();
					track('map_stack_expanded', { count: group.length });
					// Longe: aproxima primeiro, senão os ícones abertos cobririam meio bairro.
					if (leafletMap.getZoom() < FOCUS_ZOOM) {
						collapse();
						leafletMap.once('moveend', () => spiderfy(L, leafletMap, key, created, groupById(key)));
						focus(leafletMap, created.getLatLng(), FOCUS_ZOOM);
					} else spiderfy(L, leafletMap, key, created, groupById(key));
				});
				stacksByKey.set(key, created);
				stack = created;
			}
			keep.add(stack.addTo(leafletMap));
		}
		for (const marker of spider?.members ?? []) keep.add(marker);
		for (const marker of [...markersById.values(), ...stacksByKey.values()]) if (!keep.has(marker)) marker.remove();
	}

	$effect(() => {
		if (map && leaflet) syncMarkers(leaflet, map);
	});

	// Balão de evento: o mapa anda para ele abrir inteiro abaixo da caixa do topo (que fica por cima do mapa).
	// Um ponto só, alterado quando a caixa muda de altura: o Leaflet lê este mesmo objeto a cada balão aberto.
	let eventPopupPadding: Leaflet.Point | null = null;
	$effect(() => {
		if (!leaflet) return;
		eventPopupPadding ??= leaflet.point(12, 0);
		eventPopupPadding.y = topPadding + 12;
	});

	// Eventos do tema: um alfinete por endereço, com a lista dos eventos dali no balão (em ordem de data).
	$effect(() => {
		if (!map || !leaflet || !eventTheme || !visibleEvents.length) return;
		const L = leaflet;
		const theme = eventTheme;
		const spots = Map.groupBy(visibleEvents, (event) => `${event.latitude.toFixed(5)},${event.longitude.toFixed(5)}`);
		const layer = L.layerGroup(
			[...spots.values()].map((group) =>
				L.marker([group[0].latitude, group[0].longitude], {
					icon: eventPin(L, theme, group.length),
					title: group.length === 1 ? group[0].title : `${group.length} eventos neste lugar`,
					zIndexOffset: 500
				})
					.bindPopup(() => eventPopup(theme, group), {
						maxWidth: 300,
						maxHeight: 320,
						autoPanPaddingTopLeft: untrack(() => eventPopupPadding) ?? undefined,
						autoPanPaddingBottomRight: L.point(12, 12)
					})
					.on('click', (event) => {
						L.DomEvent.stopPropagation(event);
						track('map_event_pin_opened', { theme, count: group.length, event_id: group[0].id, event_title: group[0].title });
					})
			)
		).addTo(map);
		return () => layer.remove();
	});

	const groupById = (key: string) => key.split('|').flatMap((id) => placesById.get(id) ?? []);

	$effect(() => {
		if (!map || !leaflet || !pickedPoint) return;
		const marker = leaflet
			.marker([pickedPoint.latitude, pickedPoint.longitude], {
				icon: leaflet.divIcon({
					className: '',
					html: `<div class="drop-shadow-md">${artHtml('📍', 'block h-9 w-9')}</div>`,
					iconSize: [36, 36],
					iconAnchor: [11, 34]
				}),
				draggable: true,
				title: 'Local do novo ponto (arraste para ajustar)',
				zIndexOffset: 1000
			})
			.on('dragend', () => pick(marker.getLatLng(), 'drag'))
			.addTo(map);
		// Marcado pelo GPS fora da área visível: leva o mapa até o pino.
		if (!map.getBounds().contains(marker.getLatLng())) map.panTo(marker.getLatLng());
		return () => marker.remove();
	});

	function pick({ lat, lng }: Leaflet.LatLng, method: 'long_press' | 'drag') {
		const round = (value: number) => Number(value.toFixed(COORDINATE_DECIMALS));
		onpickpoint({ latitude: round(lat), longitude: round(lng) }, method);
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
					track('map_dot_clicked', { category });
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

	// Uma vez só, depois do enquadramento: voa até o lugar do link e o seleciona
	// (celular: painel de baixo; computador: balãozinho; no mesmo endereço de outros, abre o grupo).
	let focusDone = false;
	$effect(() => {
		if (!map || !leaflet || !focusPlace || focusDone) return;
		const target = focusPlace;
		if (!visiblePlaces.some((place) => place.id === target.id)) return;
		focusDone = true;
		const L = leaflet;
		const leafletMap = map;
		const sheet = untrack(() => onplaceselect);
		const withSheet = Boolean(sheet && isPhone());
		if (withSheet) sheet!(target);
		focus(leafletMap, L.latLng(target.latitude, target.longitude), FOCUS_ZOOM, withSheet);
		if (withSheet) return;
		leafletMap.once('moveend', () => {
			const marker = markersById.get(target.id);
			if (marker && leafletMap.hasLayer(marker)) return marker.openPopup();
			const key = [...stacksByKey.keys()].find((candidate) => candidate.split('|').includes(target.id));
			const stack = key && stacksByKey.get(key);
			if (!key || !stack) return;
			spiderfy(L, leafletMap, key, stack, groupById(key));
			markersById.get(target.id)?.openPopup();
		});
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
			// Adicionado depois do zoom: no canto de baixo o Leaflet empilha o último por cima.
			locateControl(L, leafletMap).addTo(leafletMap);
			L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
				maxZoom: 19,
				attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
			}).addTo(leafletMap);

			// Botão direito no computador; no celular o Leaflet transforma "segurar o dedo" em contextmenu.
			leafletMap.on('contextmenu', (event) => pick(event.latlng, 'long_press'));

			const reportView = () => {
				const bounds = leafletMap.getBounds();
				onviewchange?.({ south: bounds.getSouth(), west: bounds.getWest(), north: bounds.getNorth(), east: bounds.getEast(), zoom: leafletMap.getZoom() });
			};
			leafletMap.on('moveend', reportView);
			// Registrado antes de qualquer once('moveend'): quem voa até um ponto já encontra o alfinete no mapa.
			leafletMap.on('moveend', () => untrack(() => syncMarkers(L, leafletMap)));
			// Grupo aberto é desenhado em pixels: mudar o zoom ou clicar fora fecha.
			leafletMap.on('zoomstart', collapse);
			leafletMap.on('click', () => {
				collapse();
				onplaceselect?.(null);
			});
			leafletMap.on('dragstart', () => ondragstart?.());

			canvas = L.canvas({ padding: 0.5 });
			leaflet = L;
			map = leafletMap;
			reportView();
			// Veio para ver um lugar: não puxa o mapa para onde a pessoa está.
			if (!untrack(() => focusPlace)) locateUser(L, leafletMap, () => destroyed);
		})();

		return () => {
			destroyed = true;
			instance?.remove();
		};
	});

	// Centraliza o ponto na área visível abaixo do cabeçalho, para o popup não ficar escondido atrás dele.
	// Com o painel de baixo aberto (celular), o ponto fica no meio do pedaço de mapa entre a caixa e o painel.
	function focus(leafletMap: Leaflet.Map, position: Leaflet.LatLng, zoom: number, withSheet = false) {
		const markerPoint = leafletMap.project(position, zoom);
		const sheetHeight = withSheet ? leafletMap.getSize().y * SHEET_SHARE : 0;
		leafletMap.flyTo(leafletMap.unproject(markerPoint.subtract([0, (topPadding - sheetHeight) / 2]), zoom), zoom);
	}

	const userZoom = (leafletMap: Leaflet.Map) => (leafletMap.getSize().x < PHONE_MAX_WIDTH ? USER_ZOOM_PHONE : USER_ZOOM);
	let userDot: Leaflet.CircleMarker | null = null;

	function showUserDot(L: typeof Leaflet, leafletMap: Leaflet.Map, position: Leaflet.LatLng) {
		if (userDot) return userDot.setLatLng(position);
		userDot = L.circleMarker(position, { radius: 8, color: '#fff', weight: 3, fillColor: USER_COLOR, fillOpacity: 1, className: 'user-dot' })
			.bindTooltip('Você está aqui')
			.addTo(leafletMap);
	}

	// Se a pessoa permitir e estiver perto da área, o mapa começa nela; senão fica no enquadramento da área.
	function locateUser(L: typeof Leaflet, leafletMap: Leaflet.Map, isDestroyed: () => boolean) {
		if (!navigator.geolocation) return;

		navigator.geolocation.getCurrentPosition(
			({ coords }) => {
				if (isDestroyed()) return;
				const position = L.latLng(coords.latitude, coords.longitude);
				const showUser = () => !isDestroyed() && showUserDot(L, leafletMap, position);
				const near = position.distanceTo(L.latLng(home.center)) <= home.radiusMeters;
				track('map_user_located', { near_area: near });
				onuserlocated?.([coords.latitude, coords.longitude]);

				// Longe da área: centralizar na pessoa mostraria um mapa sem nada da área escolhida.
				if (!near) {
					showUser();
					return;
				}
				// A bolinha só aparece quando o mapa termina de chegar na pessoa.
				leafletMap.once('moveend', showUser);
				setTimeout(showUser, USER_DOT_FALLBACK_MS); // se o mapa não precisar se mexer, não há moveend
				focus(leafletMap, position, userZoom(leafletMap));
			},
			() => {}, // Sem permissão ou sem sinal: segue no enquadramento do bairro.
			{ timeout: LOCATION_TIMEOUT_MS, maximumAge: LOCATION_MAX_AGE_MS }
		);
	}

	// Botão "Onde estou": volta para a pessoa depois de arrastar o mapa (aqui não importa se está longe da área).
	function locateControl(L: typeof Leaflet, leafletMap: Leaflet.Map) {
		const Control = L.Control.extend({
			onAdd() {
				const button = L.DomUtil.create('button', 'locate-button');
				button.type = 'button';
				button.title = 'Onde estou';
				button.setAttribute('aria-label', 'Onde estou');
				button.innerHTML = artHtml('📍', 'mx-auto block h-5 w-5');
				L.DomEvent.disableClickPropagation(button);
				L.DomEvent.on(button, 'click', () => {
					if (!navigator.geolocation) {
						track('map_locate_clicked', { result: 'unsupported' });
						return (button.title = 'Este navegador não informa a localização');
					}
					button.classList.add('is-busy');
					navigator.geolocation.getCurrentPosition(
						({ coords }) => {
							button.classList.remove('is-busy');
							track('map_locate_clicked', { result: 'success' });
							onuserlocated?.([coords.latitude, coords.longitude]);
							const position = L.latLng(coords.latitude, coords.longitude);
							leafletMap.once('moveend', () => showUserDot(L, leafletMap, position));
							focus(leafletMap, position, Math.max(leafletMap.getZoom(), userZoom(leafletMap)));
						},
						() => {
							button.classList.remove('is-busy');
							track('map_locate_clicked', { result: 'error' });
							alert('Não deu para saber onde você está. Libere a localização para este site nas configurações do navegador.');
						},
						{ timeout: LOCATION_TIMEOUT_MS, maximumAge: LOCATION_MAX_AGE_MS }
					);
				});
				return button;
			}
		});
		return new Control({ position: 'bottomright' });
	}

	// Celular: "Compartilhar" no balão do evento abre a tela de compartilhar do aparelho (sem ela, o WhatsApp).
	async function shareEventFromPopup(button: HTMLElement) {
		const event = visibleEvents.find((candidate) => candidate.id === button.dataset.shareEvent);
		if (!event) return;
		const text = eventShareText(
			{ title: event.title, description: null, startsAt: event.startsAt, location: event.location, place: null, area: event.areaName ? { name: event.areaName } : null },
			shareLink(location.origin + eventPath(event), 'event')
		);
		track('share_clicked', { content_type: 'event', content_id: event.id, title: event.title });
		if (navigator.share) {
			try {
				await navigator.share({ title: event.title, text });
				track('share_completed', { content_type: 'event', content_id: event.id, method: 'native' });
				return;
			} catch (error) {
				if ((error as Error).name === 'AbortError') return;
			}
		}
		track('share_completed', { content_type: 'event', content_id: event.id, method: 'whatsapp' });
		window.open(whatsappShareUrl(text), '_blank', 'noopener');
	}

	function suggestEditFromPopup(event: MouseEvent) {
		const share = (event.target as HTMLElement).closest<HTMLElement>('[data-share-event]');
		if (share) return void shareEventFromPopup(share);
		const button = (event.target as HTMLElement).closest<HTMLElement>('[data-suggest-edit]');
		const place = button?.dataset.suggestEdit && placesById.get(button.dataset.suggestEdit);
		if (!place) return;
		map?.closePopup();
		onsuggestedit(place);
	}

	// Um ícone por categoria, usado por todos os alfinetes dela.
	const iconsByCategory = new Map<Category, Leaflet.Icon>();

	function pin(L: typeof Leaflet, category: Category) {
		let icon = iconsByCategory.get(category);
		if (!icon) {
			const { color, emoji } = CATEGORIES[category];
			icon = L.icon({ iconUrl: roundPinUrl(emoji, color), iconSize: [44, 44], iconAnchor: [22, 22], popupAnchor: [0, -18] });
			iconsByCategory.set(category, icon);
		}
		return icon;
	}

	const pinWithBadge = (url: string, width: number, height: number, badge: string) =>
		`<img src="${url}" width="${width}" height="${height}" alt="" class="block max-w-none" />${badge}`;

	// Ícone do prédio: a categoria, se todos forem iguais; senão um prédio. O número diz quantos lugares tem ali.
	function stackPin(L: typeof Leaflet, group: Place[]) {
		const [first] = group;
		const same = group.every((place) => place.category === first.category);
		const { color, emoji } = same ? CATEGORIES[first.category] : { color: '#1e1240', emoji: '🏢' };
		const badge = `<span class="absolute -top-0.5 -right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-magenta px-1 text-[11px] leading-none font-bold text-white">${group.length}</span>`;
		return L.divIcon({
			className: '',
			html: pinWithBadge(roundPinUrl(emoji, color), 48, 48, badge),
			iconSize: [48, 48],
			iconAnchor: [24, 24]
		});
	}

	// Gota (ponta embaixo), diferente da bolinha dos lugares: é evento, não ponto fixo.
	function eventPin(L: typeof Leaflet, theme: EventTheme, count: number) {
		const { color, emoji } = EVENT_THEMES[theme];
		const badge = count > 1
			? `<span class="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-white bg-gray-900 px-1 text-[11px] leading-none font-bold text-white">${count}</span>`
			: '';
		return L.divIcon({
			className: '',
			html: pinWithBadge(dropPinUrl(emoji, color), 48, 56, badge),
			iconSize: [48, 56],
			// A ponta da gota (embaixo, no meio) fica no endereço.
			iconAnchor: [24, 52],
			popupAnchor: [0, -50]
		});
	}

	const MAX_EVENTS_IN_POPUP = 8;

	function eventPopup(theme: EventTheme, group: MapEvent[]) {
		const { color, emoji, label } = EVENT_THEMES[theme];
		const shown = group.slice(0, MAX_EVENTS_IN_POPUP);
		const { location, areaName, approximate } = group[0];
		const place = location ?? areaName ?? '';
		const items = shown
			.map(
				(event) => `
				<li>
					<a href="${escapeHtml(eventPath(event))}" class="font-semibold text-gray-900 hover:text-indigo-600 hover:underline">${escapeHtml(event.title)}</a>
					<div class="text-xs text-gray-500">${escapeHtml(formatEventDate(event.startsAt))}</div>
					<button type="button" data-share-event="${escapeHtml(event.id)}" class="mt-1 rounded-full border border-gray-300 bg-white px-2.5 py-1 text-xs font-bold text-gray-700 active:bg-gray-100 sm:hidden">${artHtml('📤')} Compartilhar</button>
				</li>`
			)
			.join('');
		const more = group.length > shown.length ? `<div class="text-xs text-gray-500">e mais ${group.length - shown.length} no mural</div>` : '';
		return `
			<div class="space-y-2 text-sm">
				<div class="text-xs font-medium" style="color:${color}">${artHtml(emoji)} ${label}${group.length > 1 ? ` · ${group.length} eventos` : ''}</div>
				<ul class="space-y-2">${items}</ul>
				${more}
				${place ? `<div class="text-gray-500">${artHtml('📍')} ${escapeHtml(place)}</div>` : ''}
				${approximate ? `<div class="text-xs text-amber-700">Local aproximado${areaName ? ` (${escapeHtml(areaName)})` : ''}: confira o endereço na página do evento.</div>` : ''}
			</div>`;
	}

	const escapeHtml = (text: string) =>
		text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

	function popup(place: Place) {
		const { color, emoji, label } = CATEGORIES[place.category];
		// O clique nos links de contato é contado pelo layout (atributos data-ph-*).
		const link = (href: string, text: string, channel: 'whatsapp' | 'phone' | 'directions') =>
			`<a href="${escapeHtml(href)}" target="_blank" rel="noopener" ${trackAttributesHtml('place_contact_clicked', { place_id: place.id, place_name: place.name, category: place.category, channel, surface: 'map_popup' }, escapeHtml)} class="font-medium text-indigo-600 hover:underline">${text}</a>`;

		return `
			<div class="space-y-1 text-sm">
				<div class="text-xs font-medium" style="color:${color}">${artHtml(emoji)} ${label}</div>
				<div class="text-base font-semibold text-gray-900">${escapeHtml(place.name)}</div>
				${place.description ? `<div class="text-gray-700">${escapeHtml(place.description)}</div>` : ''}
				${place.address ? `<div class="text-gray-500">${escapeHtml(place.address)}</div>` : ''}
				<div class="flex gap-4 pt-1">
					${place.phone ? link(`tel:${place.phone.replace(/[^\d+]/g, '')}`, 'Ligar', 'phone') : ''}
					${place.whatsapp ? link(whatsappLink(place.whatsapp), 'WhatsApp', 'whatsapp') : ''}
					${link(directionsLink(place), 'Como chegar', 'directions')}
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
