import { json } from '@sveltejs/kit';
import { listEvents, listMapEvents, suggestEvent } from '$api/api/portal/(services)/events';
import type { RequestHandler } from './$types';

// ?map=1: só os de tema (corrida, Natal) com alfinete, de hoje em diante, para o mapa.
export const GET: RequestHandler = async ({ url }) => {
	const area = url.searchParams.get('area');
	if (url.searchParams.has('map')) return json(await listMapEvents(area));
	// ?from=2026-01-01&to=2026-12-31: só esses dias (o mural pede a semana e o ano de hoje).
	return json(await listEvents(area, url.searchParams.get('from'), url.searchParams.get('to')));
};

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	const body = await request.json().catch(() => null);
	await suggestEvent(body, getClientAddress());
	return json({ received: true }, { status: 202 });
};
