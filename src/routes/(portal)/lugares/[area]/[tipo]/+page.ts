import { error } from '@sveltejs/kit';
import type { AreaDetail } from '$lib/types/portal/areas';
import type { Place } from '$lib/types/portal/places';
import { countPlaceTypes, findPlaceType, isOfType } from '$lib/utils/portal/placeTypes';
import type { PageLoad } from './$types';

// /lugares/savassi/para-date: os lugares do tipo só nesta área (os da área inteira vêm juntos para contar os outros tipos).
export const load: PageLoad = async ({ fetch, params }) => {
	const type = findPlaceType(params.tipo);
	if (!type) error(404, 'Tipo de lugar não encontrado.');
	const slug = encodeURIComponent(params.area);
	const [areaResponse, placesResponse] = await Promise.all([fetch(`/api/portal/areas/${slug}`), fetch(`/api/portal/places?area=${slug}`)]);
	if (areaResponse.status === 404) error(404, 'Bairro ou comunidade não encontrado.');
	if (!areaResponse.ok || !placesResponse.ok) error(502, 'Não foi possível carregar os lugares.');
	const { slug: areaSlug, name, kind }: AreaDetail = await areaResponse.json();
	const all: Place[] = await placesResponse.json();
	const places = all.filter((place) => isOfType(place, type)).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
	return { type, places, counts: countPlaceTypes(all), area: { slug: areaSlug, name, kind } };
};
