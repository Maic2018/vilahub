import type { CommunityEvent } from '$lib/types/portal/events';
import type { Category, Place } from '$lib/types/portal/places';
import { inArea, WHOLE_CITY_SLUG } from './areas.ts';
import { CATEGORIES, normalizeText } from './places.ts';

export const SITE_NAME = 'Mundalera';
const CITY_NAME = 'Belo Horizonte';
const REGION = 'MG';
// 8 caracteres do uuid (4 bilhões de combinações) bastam para os milhares de pontos da cidade.
const ID_PREFIX_LENGTH = 8;

export const slugify = (text: string) =>
	normalizeText(text)
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

/** /lugar/padaria-pao-bom-1a2b3c4d: o nome ajuda na busca, o pedaço do id garante que é único. */
export const placePath = (place: Pick<Place, 'id' | 'name'>) =>
	`/lugar/${[slugify(place.name), place.id.slice(0, ID_PREFIX_LENGTH)].filter(Boolean).join('-')}`;

/** /evento/visita-do-papai-noel-1a2b3c4d: o nome do evento ajuda na busca do Google. */
export const eventPath = (event: Pick<CommunityEvent, 'id' | 'title'>) =>
	`/evento/${[slugify(event.title), event.id.slice(0, ID_PREFIX_LENGTH)].filter(Boolean).join('-')}`;

export const idPrefixFromSlug = (slug: string) => slug.slice(-ID_PREFIX_LENGTH);

/** Página do bairro/comunidade com os lugares agrupados por categoria. */
export const areaPath = (slug: string) => `/lugares/${slug}`;

/** Mural de eventos da área: /mural/betania; a cidade toda fica em /mural. */
export const muralPath = (slug: string) => (slug === WHOLE_CITY_SLUG ? '/mural' : `/mural/${slug}`);

/** Âncora da categoria dentro da página da área: /lugares/betania#comercio. */
export const categoryAnchor = (category: Category) => slugify(CATEGORIES[category].label);

/** "na Vila Estrela, Belo Horizonte" (comunidade primeiro: é como o lugar é conhecido); sem área, só a cidade. */
export const placeArea = (place: Place) => {
	const area = place.community ?? place.neighborhood;
	return area ? `${inArea(area)}, ${CITY_NAME}` : `em ${CITY_NAME}`;
};

export const placeDescription = (place: Place) =>
	[`${place.name}: ${CATEGORIES[place.category].label.toLowerCase()} ${placeArea(place)}`, place.address, place.description]
		.filter(Boolean)
		.map((sentence) => sentence!.replace(/\.$/, ''))
		.join('. ') + '.';

// Tipos do schema.org que o Google entende para cada categoria do mapa.
const SCHEMA_TYPES: Record<Category, string> = {
	tourism: 'TouristAttraction',
	store: 'Store',
	food: 'FoodEstablishment',
	service: 'LocalBusiness',
	health: 'MedicalBusiness',
	education: 'EducationalOrganization',
	religion: 'PlaceOfWorship',
	public: 'GovernmentBuilding',
	recreation: 'Park',
	meeting_point: 'Place'
};

const postalAddress = (streetAddress: string | null) => ({
	'@type': 'PostalAddress',
	...(streetAddress && { streetAddress }),
	addressLocality: CITY_NAME,
	addressRegion: REGION,
	addressCountry: 'BR'
});

export const placeJsonLd = (place: Place, url: string) => ({
	'@context': 'https://schema.org',
	'@type': SCHEMA_TYPES[place.category],
	name: place.name,
	url,
	...(place.description && { description: place.description }),
	...((place.phone ?? place.whatsapp) && { telephone: place.phone ?? place.whatsapp }),
	address: postalAddress([place.address, place.community, place.neighborhood].filter(Boolean).join(', ') || null),
	geo: { '@type': 'GeoCoordinates', latitude: place.latitude, longitude: place.longitude }
});

export const eventJsonLd = (event: CommunityEvent, url: string) => ({
	'@context': 'https://schema.org',
	'@type': 'Event',
	name: event.title,
	url,
	startDate: event.startsAt,
	eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
	eventStatus: 'https://schema.org/EventScheduled',
	...(event.description && { description: event.description }),
	location: {
		'@type': 'Place',
		name: event.place?.name ?? event.location ?? event.area?.name ?? CITY_NAME,
		address: postalAddress([event.location, event.area?.name].filter(Boolean).join(', ') || null)
	}
});

/**
 * Tag <script> com o JSON-LD. Os dados vêm de cadastro (OSM/sugestões): sem trocar "<", um nome com
 * "</script>" fecharia a tag e injetaria HTML na página.
 */
export const jsonLdScript = (data: unknown) =>
	`<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;

const escapeXml = (text: string) =>
	text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

export function sitemapXml(origin: string, paths: string[]) {
	const urls = paths.map((path) => `<url><loc>${escapeXml(origin + path)}</loc></url>`).join('');
	return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;
}

/**
 * Todas as páginas públicas: as fixas, uma por bairro/comunidade com pontos, o mural das áreas com eventos
 * (mural vazio não interessa ao Google), os tipos de lugar com pontos, uma por ponto e uma por evento futuro.
 */
export function sitemapPaths(places: Place[], areaSlugs: string[], muralSlugs: string[] = [], typePaths: string[] = [], events: Pick<CommunityEvent, 'id' | 'title'>[] = []) {
	return [
		'/',
		'/lugares',
		'/lugares/por-tipo',
		'/mural',
		'/reveillon',
		'/sobre',
		'/contato',
		...areaSlugs.map(areaPath),
		...typePaths,
		...muralSlugs.map(muralPath),
		...places.map(placePath),
		...events.map(eventPath)
	];
}
