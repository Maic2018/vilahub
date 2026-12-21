import { error, redirect } from '@sveltejs/kit';
import type { AreaListItem } from '$lib/types/portal/areas';
import type { CommunityEvent } from '$lib/types/portal/events';
import type { Place } from '$lib/types/portal/places';
import type { Street } from '$lib/types/portal/streets';
import { DEFAULT_AREA, WHOLE_CITY_SLUG } from '$lib/utils/portal/areas';
import { muralRange } from '$lib/utils/portal/events';
import { muralPath } from '$lib/utils/portal/seo';
import type { PageLoad } from './$types';

// /mural/betania: eventos da área (marcados nela ou em local dela); /mural, os da cidade toda.
// Endereço próprio por área para o Google ter uma página para "eventos no Betânia".
export const load: PageLoad = async ({ fetch, params, url }) => {
	// Links antigos (/mural?area=betania) e /mural/bh vão para o endereço certo.
	const legacy = url.searchParams.get('area');
	if (legacy) redirect(301, muralPath(legacy));
	if (params.area === WHOLE_CITY_SLUG) redirect(301, muralPath(WHOLE_CITY_SLUG));

	const slug = params.area ?? DEFAULT_AREA;
	const wholeCity = slug === WHOLE_CITY_SLUG;
	const area = encodeURIComponent(slug);

	async function get<T>(path: string): Promise<T> {
		const response = await fetch(path);
		if (response.status === 404) error(404, 'Bairro ou comunidade não encontrado.');
		if (!response.ok) error(502, 'Não foi possível carregar o mural.');
		return response.json();
	}

	// Só os dias que as abas (semana, mês, ano) mostram.
	const range = new URLSearchParams(muralRange());
	if (!wholeCity) range.set('area', slug);
	const [areas, events, places, streets] = await Promise.all([
		get<AreaListItem[]>('/api/portal/areas'),
		get<CommunityEvent[]>(`/api/portal/events?${range}`),
		// Locais e ruas do formulário de evento: os da área (a cidade toda seria pesado demais).
		wholeCity ? [] : get<Place[]>(`/api/portal/places?area=${area}`),
		wholeCity ? [] : get<Street[]>(`/api/portal/streets?area=${area}`)
	]);
	return { slug, areas, events, places, streets };
};
