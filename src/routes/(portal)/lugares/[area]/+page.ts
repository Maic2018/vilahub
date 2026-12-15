import { error } from '@sveltejs/kit';
import type { AreaDetail } from '$lib/types/portal/areas';
import type { Place } from '$lib/types/portal/places';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
	const slug = encodeURIComponent(params.area);
	const [areaResponse, placesResponse] = await Promise.all([fetch(`/api/portal/areas/${slug}`), fetch(`/api/portal/places?area=${slug}`)]);
	if (areaResponse.status === 404) error(404, 'Bairro ou comunidade não encontrado.');
	if (!areaResponse.ok || !placesResponse.ok) error(502, 'Não foi possível carregar os lugares.');
	const area: AreaDetail = await areaResponse.json();
	const places: Place[] = await placesResponse.json();
	return { area, places };
};
