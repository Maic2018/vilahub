import { error } from '@sveltejs/kit';
import type { AreaListItem } from '$lib/types/portal/areas';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
	const response = await fetch('/api/portal/areas');
	if (!response.ok) error(502, 'Não foi possível carregar os bairros.');
	const areas: AreaListItem[] = await response.json();
	return { areas: areas.filter((area) => area.placeCount > 0) };
};
