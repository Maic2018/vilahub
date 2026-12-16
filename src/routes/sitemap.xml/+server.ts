import { listAreas } from '$api/api/portal/(services)/areas';
import { listEvents } from '$api/api/portal/(services)/events';
import { listPortalPlaces } from '$api/api/portal/(services)/places';
import { hasHappened } from '$lib/utils/portal/events';
import { countPlaceTypes, isOfType, PLACE_TYPES, placeTypePath } from '$lib/utils/portal/placeTypes';
import { sitemapPaths, sitemapXml } from '$lib/utils/portal/seo';
import type { RequestHandler } from './$types';

// Gerado a cada pedido a partir do banco: ponto novo entra sozinho, ponto apagado sai.
// shortcut: um arquivo só; o limite do Google é 50 mil endereços (hoje ~6 mil).
export const GET: RequestHandler = async ({ url }) => {
	const [places, areas, events] = await Promise.all([listPortalPlaces(), listAreas(), listEvents(null)]);
	const areaSlugs = areas.filter((area) => area.placeCount > 0).map((area) => area.slug);
	const upcoming = events.filter((event) => !hasHappened(event.startsAt));
	const muralSlugs = [...new Set(upcoming.flatMap((event) => event.area?.slug ?? []))];

	// Tipos com lugares na cidade toda; nas áreas, só as ocasiões (as categorias já estão na página da área).
	const counts = countPlaceTypes(places);
	const cityTypes = PLACE_TYPES.filter((type) => counts[type.slug] > 0).map((type) => placeTypePath(type.slug));
	const areaOccasions = PLACE_TYPES.filter((type) => type.occasion).flatMap((type) => [
		...new Set(places.filter((place) => place.areaSlug && isOfType(place, type)).map((place) => placeTypePath(type.slug, place.areaSlug)))
	]);

	return new Response(sitemapXml(url.origin, sitemapPaths(places, areaSlugs, muralSlugs, [...cityTypes, ...areaOccasions], upcoming)), {
		headers: { 'content-type': 'application/xml; charset=utf-8', 'cache-control': 'max-age=3600' }
	});
};
