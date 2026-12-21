import { memo } from '$lib/server/memo';
import { error } from '@sveltejs/kit';
import type { Place as PlaceRow } from '@prisma/client';
import {
	findAllPlaces,
	findPlaceById,
	findPlaceDots,
	findPlacesByIdPrefix,
	findPlacesInArea,
	findPlacesInBounds,
	findRelatedPlaces,
	searchPlaces,
	type PlaceWithAreas
} from '$api/api/portal/(repositories)/places';
import { findStreetByName } from '$api/api/portal/(repositories)/streets';
import { getAreaRow } from '$api/api/portal/(services)/areas';
import type { Category, Place, PlaceDot } from '$lib/types/portal/places';
import { sendSuggestion } from '$lib/server/suggestions';
import { placeOccasions } from '$lib/utils/portal/occasions';
import { countPlaceTypes, findPlaceType, isOfType } from '$lib/utils/portal/placeTypes';
import { optionalText } from '$lib/utils/portal/address';
import {
	formatPlaceChangeEmail,
	formatPlaceSuggestionEmail,
	isKnownCategory,
	normalizeText,
	validatePlaceSuggestion
} from '$lib/utils/portal/places';

const MIN_SEARCH_LENGTH = 2;
const MAX_SEARCH_LENGTH = 60;
const MAX_SEARCH_RESULTS = 60;
// Bairros grandes no zoom de rua ficam bem abaixo disso; o limite evita baixar a cidade inteira de uma vez.
const MAX_BOUNDS_SPAN = 0.06;
const MAX_BOUNDS_RESULTS = 1000;
const MAX_RELATED = 8;
// 8 letras do id no link /lugar/nome-1a2b3c4d.
const ID_PREFIX_PATTERN = /^[0-9a-f-]{8,36}$/;

// Pontos cadastrados à mão no Prisma Studio podem ter uma categoria que o mapa ainda não conhece.
const hasKnownCategory = <T extends PlaceRow>(place: T): place is T & { category: Category } => isKnownCategory(place.category);

function toPlace({ areas, searchText: _searchText, osmId: _osmId, createdAt: _createdAt, updatedAt: _updatedAt, ...place }: PlaceWithAreas & { category: Category }): Place {
	const byKind = (kind: string) => areas.find(({ area }) => area.kind === kind)?.area ?? null;
	const neighborhood = byKind('bairro');
	const community = byKind('comunidade') ?? byKind('aglomerado');
	return {
		...place,
		neighborhood: neighborhood?.name ?? null,
		community: community?.name ?? null,
		areaSlug: (community ?? neighborhood)?.slug ?? null
	};
}

const toPlaces = (rows: PlaceWithAreas[]) => rows.filter(hasKnownCategory).map(toPlace);

/** Todos os pontos: só para o sitemap (o mapa pede por área, por região visível ou por busca). */
export const listPortalPlaces = async () => toPlaces(await findAllPlaces());

// 5 casas decimais (~1 m) bastam para uma bolinha no mapa e deixam a resposta bem menor.
const round = (value: number) => Math.round(value * 1e5) / 1e5;

/** Todos os pontos da cidade, só posição e categoria (~200 KB), para as bolinhas de "Toda BH". Guardado em memória. */
export const listPlaceDots = (): Promise<PlaceDot[]> => memo('place-dots', loadPlaceDots);

const loadPlaceDots = async (): Promise<PlaceDot[]> =>
	(await findPlaceDots())
		.filter((dot): dot is typeof dot & { category: Category } => isKnownCategory(dot.category))
		.map((dot): PlaceDot => {
			const occasions = placeOccasions(dot);
			return occasions.length
				? [round(dot.latitude), round(dot.longitude), dot.category, occasions]
				: [round(dot.latitude), round(dot.longitude), dot.category];
		});

export const listAreaPlaces = async (slug: string) => toPlaces(await findPlacesInArea((await getAreaRow(slug)).id));

/** Quantos lugares de cada tipo (para date, comércio...) na cidade toda. */
export const countTypes = async () =>
	countPlaceTypes((await findPlaceDots()).filter((dot): dot is typeof dot & { category: Category } => isKnownCategory(dot.category)));

/** Lugares de um tipo (/lugares/por-tipo/para-date), na cidade toda ou numa área. */
export async function listPlacesOfType(slug: string, areaSlug: string | null) {
	const type = findPlaceType(slug);
	if (!type) error(404, 'Tipo de lugar não encontrado.');
	const places = areaSlug ? await listAreaPlaces(areaSlug) : await listPortalPlaces();
	return places.filter((place) => isOfType(place, type)).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

export async function listPlacesInBounds(bounds: string) {
	const [south, west, north, east] = bounds.split(',').map(Number);
	const valid = [south, west, north, east].every(Number.isFinite) && south < north && west < east;
	if (!valid) error(400, 'Região do mapa inválida.');
	if (north - south > MAX_BOUNDS_SPAN || east - west > MAX_BOUNDS_SPAN) error(400, 'Aproxime o mapa para ver os pontos.');
	return toPlaces(await findPlacesInBounds(south, west, north, east, MAX_BOUNDS_RESULTS));
}

export async function findPlaces(search: string) {
	const query = normalizeText(search.trim());
	if (query.length < MIN_SEARCH_LENGTH) return [];
	if (query.length > MAX_SEARCH_LENGTH) error(400, 'Busca muito longa.');
	return toPlaces(await searchPlaces(query, MAX_SEARCH_RESULTS));
}

/** Página do lugar: o ponto (pelo começo do id) e outros da mesma categoria na mesma área. */
export async function getPlacePage(idPrefix: string) {
	if (!ID_PREFIX_PATTERN.test(idPrefix)) error(404, 'Lugar não encontrado.');
	const [row] = await findPlacesByIdPrefix(idPrefix);
	if (!row || !hasKnownCategory(row)) error(404, 'Lugar não encontrado.');
	const place = toPlace(row);
	const related = toPlaces(await findRelatedPlaces(place.category, place.areaSlug, place.id, MAX_RELATED));
	return { place, related };
}

// Com placeId é sugestão de alteração de um ponto existente; sem, é ponto novo.
export async function suggestPlace(input: unknown, clientAddress: string) {
	const result = validatePlaceSuggestion(input);
	if ('error' in result) error(400, result.error);

	const fields = input as Record<string, unknown>;
	const placeId = optionalText(fields.placeId);
	if (!placeId) {
		const street = !result.data.location && result.data.street ? await findStreetByName(result.data.street) : null;
		const streetCenter = street && { latitude: (street.south + street.north) / 2, longitude: (street.west + street.east) / 2 };
		return sendSuggestion(formatPlaceSuggestionEmail(result.data, streetCenter), clientAddress);
	}

	const current = await findPlaceById(placeId);
	if (!current || !hasKnownCategory(current)) error(400, 'Ponto não encontrado.');

	const email = formatPlaceChangeEmail(current, result.data, fields.closed === true);
	if (!email) error(400, 'Nenhuma alteração sugerida.');
	await sendSuggestion(email, clientAddress);
}
