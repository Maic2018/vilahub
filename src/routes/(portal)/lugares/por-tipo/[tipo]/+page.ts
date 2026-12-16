import { error } from '@sveltejs/kit';
import type { Place } from '$lib/types/portal/places';
import { findPlaceType } from '$lib/utils/portal/placeTypes';
import type { PageLoad } from './$types';

// /lugares/por-tipo/para-date: todos os lugares do tipo na cidade, agrupados por bairro.
export const load: PageLoad = async ({ fetch, params }) => {
	const type = findPlaceType(params.tipo);
	if (!type) error(404, 'Tipo de lugar não encontrado.');
	const [placesResponse, countsResponse] = await Promise.all([
		fetch(`/api/portal/places?type=${encodeURIComponent(type.slug)}`),
		fetch('/api/portal/places?types=1')
	]);
	if (!placesResponse.ok || !countsResponse.ok) error(502, 'Não foi possível carregar os lugares.');
	const places: Place[] = await placesResponse.json();
	const counts: Record<string, number> = await countsResponse.json();
	return { type, places, counts };
};
