import { json } from '@sveltejs/kit';
import { sendContactMessage } from '$api/api/portal/(services)/contact';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
	const body = await request.json().catch(() => null);
	await sendContactMessage(body, getClientAddress());
	return json({ received: true }, { status: 202 });
};
