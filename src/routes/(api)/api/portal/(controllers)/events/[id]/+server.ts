import { json } from '@sveltejs/kit';
import { getEventPage } from '$api/api/portal/(services)/events';
import type { RequestHandler } from './$types';

// [id] pode ser só o começo do id (o pedaço que vai no link da página do evento).
export const GET: RequestHandler = async ({ params }) => json(await getEventPage(params.id));
