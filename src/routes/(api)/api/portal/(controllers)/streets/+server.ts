import { error, json } from '@sveltejs/kit';
import { findStreets, listAreaStreets } from '$api/api/portal/(services)/streets';
import type { RequestHandler } from './$types';

// ?area: ruas da área (com limites, para o mapa). ?q: busca na cidade, com as da ?area primeiro.
export const GET: RequestHandler = async ({ url }) => {
	const area = url.searchParams.get('area');
	const search = url.searchParams.get('q');
	if (search !== null) return json(await findStreets(search, area));
	if (area) return json(await listAreaStreets(area));
	error(400, 'Informe area ou q.');
};
