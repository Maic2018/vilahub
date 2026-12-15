import { error, json } from '@sveltejs/kit';
import { findPlaces, listAreaPlaces, listPlaceDots, listPlacesInBounds, suggestPlace } from '$api/api/portal/(services)/places';
import type { RequestHandler } from './$types';

// A cidade tem milhares de pontos: o mapa pede os de uma área, os da região visível, os de uma busca
// ou, com ?dots=1, todos resumidos (posição e categoria) para as bolinhas da cidade toda.
export const GET: RequestHandler = async ({ url, setHeaders }) => {
	if (url.searchParams.has('dots')) {
		setHeaders({ 'cache-control': 'public, max-age=600' });
		return json(await listPlaceDots());
	}
	const area = url.searchParams.get('area');
	const bounds = url.searchParams.get('bounds');
	const search = url.searchParams.get('q');
	if (area) return json(await listAreaPlaces(area));
	if (bounds) return json(await listPlacesInBounds(bounds));
	if (search !== null) return json(await findPlaces(search));
	error(400, 'Informe area, bounds, q ou dots.');
};

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	const body = await request.json().catch(() => null);
	await suggestPlace(body, getClientAddress());
	return json({ received: true }, { status: 202 });
};
