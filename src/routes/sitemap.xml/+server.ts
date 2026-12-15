import { listAreas } from '$api/api/portal/(services)/areas';
import { listPortalPlaces } from '$api/api/portal/(services)/places';
import { sitemapPaths, sitemapXml } from '$lib/utils/portal/seo';
import type { RequestHandler } from './$types';

// Gerado a cada pedido a partir do banco: ponto novo entra sozinho, ponto apagado sai.
// shortcut: um arquivo só; o limite do Google é 50 mil endereços (hoje ~5 mil).
export const GET: RequestHandler = async ({ url }) => {
	const [places, areas] = await Promise.all([listPortalPlaces(), listAreas()]);
	const areaSlugs = areas.filter((area) => area.placeCount > 0).map((area) => area.slug);
	return new Response(sitemapXml(url.origin, sitemapPaths(places, areaSlugs)), {
		headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'max-age=3600' }
	});
};
