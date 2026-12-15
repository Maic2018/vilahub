import { error } from '@sveltejs/kit';
import type { AreaListItem } from '$lib/types/portal/areas';
import type { CommunityEvent } from '$lib/types/portal/events';
import type { Place } from '$lib/types/portal/places';
import type { Street } from '$lib/types/portal/streets';
import { DEFAULT_AREA, WHOLE_CITY_SLUG } from '$lib/utils/portal/areas';
import type { PageLoad } from './$types';

// /mural?area=slug: eventos da área (marcados nela ou em local dela); ?area=bh, os da cidade toda.
export const load: PageLoad = async ({ fetch, url }) => {
	const slug = url.searchParams.get('area') ?? DEFAULT_AREA;
	const wholeCity = slug === WHOLE_CITY_SLUG;
	const area = encodeURIComponent(slug);

	async function get<T>(path: string): Promise<T> {
		const response = await fetch(path);
		if (response.status === 404) error(404, 'Bairro ou comunidade não encontrado.');
		if (!response.ok) error(502, 'Não foi possível carregar o mural.');
		return response.json();
	}

	const [areas, events, places, streets] = await Promise.all([
		get<AreaListItem[]>('/api/portal/areas'),
		get<CommunityEvent[]>(wholeCity ? '/api/portal/events' : `/api/portal/events?area=${area}`),
		// Locais e ruas do formulário de evento: os da área (a cidade toda seria pesado demais).
		wholeCity ? [] : get<Place[]>(`/api/portal/places?area=${area}`),
		wholeCity ? [] : get<Street[]>(`/api/portal/streets?area=${area}`)
	]);
	return { slug, areas, events, places, streets };
};
