import { json } from '@sveltejs/kit';
import { listEvents, listMapEvents, suggestEvent } from '$api/api/portal/(services)/events';
import type { RequestHandler } from './$types';

// ?map=1: só os de tema (corrida, Natal) com alfinete, de hoje em diante, para o mapa.
export const GET: RequestHandler = async ({ url }) => {
	const area = url.searchParams.get('area');
	return json(url.searchParams.has('map') ? await listMapEvents(area) : await listEvents(area));
};

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	const body = await request.json().catch(() => null);
	await suggestEvent(body, getClientAddress());
	return json({ received: true }, { status: 202 });
};
