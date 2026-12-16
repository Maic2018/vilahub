import { listAreas } from '$api/api/portal/(services)/areas';
import { listEvents } from '$api/api/portal/(services)/events';
import { listPortalPlaces } from '$api/api/portal/(services)/places';
import { hasHappened } from '$lib/utils/portal/events';
import { sitemapPaths, sitemapXml } from '$lib/utils/portal/seo';
import type { RequestHandler } from './$types';

// Gerado a cada pedido a partir do banco: ponto novo entra sozinho, ponto apagado sai.
// shortcut: um arquivo só; o limite do Google é 50 mil endereços (hoje ~5 mil).
export const GET: RequestHandler = async ({ url }) => {
	const [places, areas, events] = await Promise.all([listPortalPlaces(), listAreas(), listEvents(null)]);
	const areaSlugs = areas.filter((area) => area.placeCount > 0).map((area) => area.slug);
	const muralSlugs = [...new Set(events.filter((event) => !hasHappened(event.startsAt)).flatMap((event) => event.area?.slug ?? []))];
	return new Response(sitemapXml(url.origin, sitemapPaths(places, areaSlugs, muralSlugs)), {
		headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'max-age=3600' }
	});
};
