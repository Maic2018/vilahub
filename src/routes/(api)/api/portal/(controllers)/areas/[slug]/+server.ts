import { json } from '@sveltejs/kit';
import { getArea } from '$api/api/portal/(services)/areas';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params }) => json(await getArea(params.slug));
