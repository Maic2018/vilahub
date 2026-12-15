import { json } from '@sveltejs/kit';
import { listEvents, suggestEvent } from '$api/api/portal/(services)/events';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ url }) => json(await listEvents(url.searchParams.get('area')));

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	const body = await request.json().catch(() => null);
	await suggestEvent(body, getClientAddress());
	return json({ received: true }, { status: 202 });
};
