import { error } from '@sveltejs/kit';
import type { AreaDetail, AreaListItem, AreaOutline } from '$lib/types/portal/areas';
import type { MapEvent } from '$lib/types/portal/events';
import type { Place, PlaceDot } from '$lib/types/portal/places';
import type { Street } from '$lib/types/portal/streets';
import { DEFAULT_AREA, WHOLE_CITY_SLUG } from '$lib/utils/portal/areas';
import type { PageLoad } from './$types';

// /?area=vila-estrela abre a área; /?area=bh, a cidade toda (pontos carregados conforme o mapa mexe).
export const load: PageLoad = async ({ fetch, url }) => {
	const slug = url.searchParams.get('area') ?? DEFAULT_AREA;
	// ?lugar=id (link da página do lugar): o mapa abre com esse ponto selecionado.
	const placeId = url.searchParams.get('lugar');
	const wholeCity = slug === WHOLE_CITY_SLUG;
	const area = encodeURIComponent(slug);

	async function get<T>(path: string): Promise<T> {
		const response = await fetch(path);
		if (response.status === 404) error(404, 'Bairro ou comunidade não encontrado.');
		if (!response.ok) error(502, 'Não foi possível carregar o mapa.');
		return response.json();
	}

	const [areas, outlines, detail, places, streets, dots, focusPlace, mapEvents] = await Promise.all([
		get<AreaListItem[]>('/api/portal/areas'),
		wholeCity ? get<AreaOutline[]>('/api/portal/areas?outlines=1') : [],
		wholeCity ? null : get<AreaDetail>(`/api/portal/areas/${area}`),
		wholeCity ? [] : get<Place[]>(`/api/portal/places?area=${area}`),
		wholeCity ? [] : get<Street[]>(`/api/portal/streets?area=${area}`),
		wholeCity ? get<PlaceDot[]>('/api/portal/places?dots=1') : [],
		placeId ? focusPlaceOf(fetch, placeId) : null,
		// Eventos de corrida e de Natal com alfinete (filtros 🏃 e 🎄). Falhou: o mapa abre sem eles.
		fetch(`/api/portal/events?map=1${wholeCity ? '' : `&area=${area}`}`)
			.then((response) => (response.ok ? (response.json() as Promise<MapEvent[]>) : []))
			.catch((): MapEvent[] => [])
	]);
	return { slug, areas, outlines, area: detail, places, streets, dots, focusPlace, mapEvents };
};

// Lugar que não existe mais: o mapa abre normal, sem ponto selecionado.
async function focusPlaceOf(fetch: typeof globalThis.fetch, id: string): Promise<Place | null> {
	const response = await fetch(`/api/portal/places/${encodeURIComponent(id)}`).catch(() => null);
	if (!response?.ok) return null;
	const { place }: { place: Place } = await response.json();
	return place;
}
