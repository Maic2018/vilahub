import { json } from '@sveltejs/kit';
import { getPlacePage } from '$api/api/portal/(services)/places';
import type { RequestHandler } from './$types';

// [id] pode ser só o começo do id (o pedaço que vai no link da página do lugar).
export const GET: RequestHandler = async ({ params }) => json(await getPlacePage(params.id));
