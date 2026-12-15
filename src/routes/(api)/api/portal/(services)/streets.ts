import { error } from '@sveltejs/kit';
import { findAreaStreets, searchStreets } from '$api/api/portal/(repositories)/streets';
import { getAreaRow } from '$api/api/portal/(services)/areas';
import { normalizeText } from '$lib/utils/portal/places';

const MIN_SEARCH_LENGTH = 2;
const MAX_SEARCH_LENGTH = 60;
const MAX_RESULTS = 15;

export const listAreaStreets = async (slug: string) => findAreaStreets((await getAreaRow(slug)).id);

// Ruas da área escolhida aparecem primeiro; o resto da cidade completa a lista.
export async function findStreets(search: string, areaSlug: string | null) {
	const query = normalizeText(search.trim());
	if (query.length < MIN_SEARCH_LENGTH) return [];
	if (query.length > MAX_SEARCH_LENGTH) error(400, 'Busca muito longa.');

	const areaId = areaSlug ? (await getAreaRow(areaSlug)).id : null;
	const fromArea = areaId ? await searchStreets(query, areaId, MAX_RESULTS) : [];
	const remaining = MAX_RESULTS - fromArea.length;
	const fromCity = remaining > 0 ? await searchStreets(query, null, MAX_RESULTS) : [];
	const seen = new Set(fromArea.map((street) => street.name));
	return [...fromArea, ...fromCity.filter((street) => !seen.has(street.name)).slice(0, remaining)];
}
