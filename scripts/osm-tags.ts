import type { Category } from '../src/lib/types/portal/places.ts';
import { normalizeText } from '../src/lib/utils/portal/places.ts';

export interface OsmElement {
	type: string;
	id: number;
	lat?: number;
	lon?: number;
	center?: { lat: number; lon: number };
	geometry?: { lat: number; lon: number }[];
	bounds?: { minlat: number; minlon: number; maxlat: number; maxlon: number };
	members?: { type: string; role: string; geometry?: { lat: number; lon: number }[] }[];
	tags?: Record<string, string>;
}

export interface ImportedPlace {
	osmId: string;
	name: string;
	category: Category;
	description: string | null;
	address: string | null;
	phone: string | null;
	whatsapp: string | null;
	latitude: number;
	longitude: number;
}

const HEALTH_AMENITIES = ['hospital', 'clinic', 'doctors', 'dentist', 'pharmacy'];
const EDUCATION_AMENITIES = ['school', 'kindergarten', 'college', 'university', 'library'];
const PUBLIC_AMENITIES = ['community_centre', 'social_facility', 'townhall', 'police', 'post_office', 'fire_station', 'courthouse'];
const FOOD_AMENITIES = ['restaurant', 'fast_food', 'bar', 'pub', 'cafe', 'ice_cream', 'food_court'];
const SERVICE_AMENITIES = ['bank', 'fuel', 'car_wash', 'veterinary'];

export function categoryFromTags(tags: Record<string, string>): Category | null {
	const { amenity = '', shop, leisure, tourism, historic, healthcare, office, craft, club } = tags;

	if (tourism || historic) return 'tourism';
	if (amenity === 'place_of_worship') return 'religion';
	if (healthcare || HEALTH_AMENITIES.includes(amenity)) return 'health';
	if (EDUCATION_AMENITIES.includes(amenity)) return 'education';
	if (PUBLIC_AMENITIES.includes(amenity) || office === 'government') return 'public';
	if (FOOD_AMENITIES.includes(amenity)) return 'food';
	if (SERVICE_AMENITIES.includes(amenity)) return 'service';
	if (leisure) return 'recreation';
	if (shop) return 'store';
	if (craft || office || club) return 'service';
	return null;
}

const TYPE_LABELS: Record<string, string> = {
	'amenity=place_of_worship': 'Igreja / templo religioso',
	'amenity=school': 'Escola',
	'amenity=kindergarten': 'Educação infantil',
	'amenity=bank': 'Banco',
	'amenity=fuel': 'Posto de combustível',
	'amenity=bar': 'Bar',
	'amenity=pub': 'Bar',
	'amenity=restaurant': 'Restaurante',
	'amenity=fast_food': 'Lanchonete',
	'amenity=cafe': 'Café',
	'amenity=pharmacy': 'Farmácia',
	'amenity=community_centre': 'Centro comunitário / associação',
	'healthcare=clinic': 'Posto de saúde / clínica',
	'office=government': 'Órgão público',
	'shop=supermarket': 'Supermercado',
	'shop=bakery': 'Padaria / mercearia',
	'shop=butcher': 'Açougue',
	'shop=hairdresser': 'Salão de beleza',
	'shop=car_repair': 'Oficina mecânica',
	'shop=mall': 'Shopping',
	'shop=furniture': 'Móveis e decoração',
	'shop=doityourself': 'Material de construção',
	'shop=perfumery': 'Perfumaria',
	'shop=stationery': 'Papelaria',
	'shop=convenience': 'Loja de conveniência',
	'leisure=park': 'Praça / parque',
	'leisure=fitness_centre': 'Academia',
	'leisure=sports_centre': 'Centro esportivo'
};

const LABEL_KEYS = ['amenity', 'healthcare', 'office', 'shop', 'leisure', 'tourism', 'craft'];

export function describeTags(tags: Record<string, string>): string | null {
	for (const key of LABEL_KEYS) {
		const label = TYPE_LABELS[`${key}=${tags[key]}`];
		if (label) return label;
	}
	return null;
}

// Curadoria manual: informações que o OpenStreetMap não tem (ex.: pontos turísticos pesquisados).
export const OVERRIDES: Record<string, Partial<ImportedPlace>> = {
	'way/111592818': {
		category: 'tourism',
		description:
			'Parque municipal de 335 mil m², antigo lixão transformado em área verde. Trilhas, nascentes, bike park e playground. Entrada gratuita.'
	}
};

export function toPlace(element: OsmElement): ImportedPlace | null {
	const tags = element.tags ?? {};
	const osmId = `${element.type}/${element.id}`;
	const category = categoryFromTags(tags);
	const latitude = element.lat ?? element.center?.lat;
	const longitude = element.lon ?? element.center?.lon;
	if (!tags.name?.trim() || !category || latitude === undefined || longitude === undefined) return null;

	const street = tags['addr:street'];
	const phone = tags.phone ?? tags['contact:phone'];

	return {
		osmId,
		name: tags.name.trim(),
		category,
		description: describeTags(tags),
		address: street ? [street, tags['addr:housenumber']].filter(Boolean).join(', ') : null,
		phone: phone ? phone.split(';')[0].trim() : null,
		whatsapp: tags['contact:whatsapp'] ?? null,
		latitude,
		longitude,
		...OVERRIDES[osmId]
	};
}

const DUPLICATE_RADIUS_METERS = 150;
const METERS_PER_DEGREE = 111_320;

type Located = Pick<ImportedPlace, 'latitude' | 'longitude'>;

function distanceInMeters(first: Located, second: Located) {
	const latitudeDelta = (first.latitude - second.latitude) * METERS_PER_DEGREE;
	const longitudeDelta =
		(first.longitude - second.longitude) * METERS_PER_DEGREE * Math.cos((first.latitude * Math.PI) / 180);
	return Math.hypot(latitudeDelta, longitudeDelta);
}

// Cadastro manual é feito com o pino da sugestão; o OSM costuma pôr o ponto na porta, a poucos metros.
const MANUAL_MATCH_RADIUS_METERS = 100;
const comparableName = (name: string) => normalizeText(name).replace(/[^a-z0-9]+/g, ' ').trim();

/**
 * Pontos cadastrados à mão (sem osmId) que agora também existem no OSM: osmId → id do cadastro manual.
 * O import atualiza o cadastro manual com os dados do OSM, mantendo o id (e os eventos ligados a ele).
 * shortcut: compara o nome inteiro (sem acento/pontuação); "Pão Bom" e "Padaria Pão Bom" não casam e
 * aparecem como "possível duplicado" no log do import.
 */
export function matchManualPlaces(imported: ImportedPlace[], manual: (Pick<ImportedPlace, 'name' | 'latitude' | 'longitude'> & { id: string })[]) {
	const matches = new Map<string, string>();
	const used = new Set<string>();
	for (const place of imported) {
		const match = manual.find(
			(candidate) =>
				!used.has(candidate.id) &&
				comparableName(candidate.name) === comparableName(place.name) &&
				distanceInMeters(candidate, place) < MANUAL_MATCH_RADIUS_METERS
		);
		if (!match) continue;
		used.add(match.id);
		matches.set(place.osmId, match.id);
	}
	return matches;
}

/** Cadastros manuais que não casaram mas têm ponto do OSM da mesma categoria muito perto: vale conferir. */
export function possibleDuplicates(
	imported: ImportedPlace[],
	manual: (Pick<ImportedPlace, 'name' | 'category' | 'latitude' | 'longitude'> & { id: string })[]
) {
	return manual.flatMap((candidate) => {
		const near = imported.find(
			(place) => place.category === candidate.category && distanceInMeters(candidate, place) < MANUAL_MATCH_RADIUS_METERS / 2
		);
		return near ? [{ manual: candidate.name, osm: near.name }] : [];
	});
}

// O OSM às vezes tem o mesmo lugar duas vezes (ponto e contorno do prédio).
// Agrupa por nome antes de medir distância: comparar todos com todos não escala para a cidade inteira.
export function removeDuplicates(places: ImportedPlace[]) {
	const keptByName = new Map<string, ImportedPlace[]>();
	const kept: ImportedPlace[] = [];
	for (const place of places) {
		const sameName = keptByName.get(normalizeText(place.name)) ?? [];
		if (sameName.some((other) => distanceInMeters(other, place) < DUPLICATE_RADIUS_METERS)) continue;
		keptByName.set(normalizeText(place.name), [...sameName, place]);
		kept.push(place);
	}
	return kept;
}

type Point = { lat: number; lon: number };
export type Ring = [number, number][]; // [latitude, longitude], no formato do Leaflet

const samePoint = (first: Point, second: Point) => first.lat === second.lat && first.lon === second.lon;

/**
 * O contorno do bairro vem do OSM em vários trechos (ways), fora de ordem e às vezes invertidos.
 * Junta os trechos pelas pontas (o OSM usa o mesmo nó na emenda, então a coordenada é idêntica)
 * até fechar cada anel. Mais de um anel = bairro em pedaços separados.
 */
export function boundaryRings(relation: OsmElement): Ring[] {
	const pieces = (relation.members ?? [])
		.filter((member) => member.type === 'way' && member.role === 'outer' && member.geometry?.length)
		.map((member) => [...member.geometry!]);
	const rings: Ring[] = [];

	while (pieces.length) {
		const ring = pieces.shift()!;
		let extended = true;
		while (extended && !samePoint(ring[0], ring[ring.length - 1])) {
			extended = false;
			const end = ring[ring.length - 1];
			const index = pieces.findIndex((piece) => samePoint(piece[0], end) || samePoint(piece[piece.length - 1], end));
			if (index === -1) break; // shortcut: anel aberto (dado do OSM quebrado); o Leaflet fecha com uma reta.
			const [piece] = pieces.splice(index, 1);
			if (!samePoint(piece[0], end)) piece.reverse();
			ring.push(...piece.slice(1));
			extended = true;
		}
		rings.push(ring.map((point): [number, number] => [point.lat, point.lon]));
	}
	return rings;
}
