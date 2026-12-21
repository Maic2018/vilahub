/**
 * Regras do geocode-events.ts (sem rede e sem banco, para testar): de "Cine Santa Tereza, Rua Estrela do Sul, 89"
 * às buscas que vão para o OpenStreetMap, do endereço mais completo para o mais curto.
 */
import { normalizeText } from '../src/lib/utils/portal/places.ts';

export interface Box {
	south: number;
	west: number;
	north: number;
	east: number;
}

const CITY = 'Belo Horizonte';
/** Local ainda não divulgado: não adianta procurar, fica no centro do bairro. */
const UNKNOWN = /a confirmar|a consultar|a definir|ponto exato|endereco nao divulgado|online/;
const STREET_TYPES = /^(rua|r\.|avenida|av\.?|praca|pca\.?|alameda|al\.|travessa|rodovia|anel rodoviario|viaduto|largo|beco)\s/;

const parts = (location: string) =>
	location
		.split(',')
		.map((part) => part.replace(/\s*\([^)]*\)/g, '').trim())
		.filter(Boolean);

export const isUnknownLocation = (location: string | null) => !location || UNKNOWN.test(normalizeText(location));

/**
 * Buscas para o OpenStreetMap: o local inteiro e depois sem o começo ("Cine Santa Tereza, Rua Estrela do Sul, 89"
 * → "Rua Estrela do Sul, 89"), sempre com a cidade no fim. Para antes de sobrar só bairro e cidade (isso é o
 * centro do bairro, que já temos).
 */
export function addressQueries(location: string | null, areaName: string | null): string[] {
	if (isUnknownLocation(location)) return [];
	const pieces = parts(location!).filter((piece) => normalizeText(piece) !== normalizeText(CITY) && !/^(mg|minas gerais|brasil)$/i.test(piece));
	const area = areaName && normalizeText(areaName);
	const queries: string[] = [];
	for (let start = 0; start < pieces.length; start++) {
		const rest = pieces.slice(start);
		// Só o bairro (ou nada além dele): não é endereço.
		if (rest.every((piece) => normalizeText(piece) === area)) break;
		// "89, Santa Tereza": número sem a rua não acha nada.
		if (/^\d/.test(rest[0])) continue;
		queries.push([...rest, CITY].join(', '));
	}
	return [...new Set(queries)];
}

/** Nome do local (o pedaço antes da primeira vírgula), para achar entre os lugares do mapa: "Cine Santa Tereza". */
export const venueName = (location: string | null) => (isUnknownLocation(location) ? null : (parts(location!)[0] ?? null));

/** O pedaço que é rua ("Rua Estrela do Sul", sem o número), para cair no meio da rua quando o endereço não é achado. */
export function streetName(location: string | null): string | null {
	if (isUnknownLocation(location)) return null;
	const street = parts(location!).find((piece) => STREET_TYPES.test(normalizeText(piece)));
	return street?.replace(/\s+\d+.*$/, '').replace(/^av\.?\s/i, 'Avenida ').replace(/^r\.\s/i, 'Rua ').trim() ?? null;
}

/** Caixa aumentada em ~margin graus para os lados (0,01° ≈ 1 km): o endereço pode estar na divisa do bairro. */
export const grow = (box: Box, margin: number): Box => ({ south: box.south - margin, west: box.west - margin, north: box.north + margin, east: box.east + margin });

export const inBox = (box: Box, latitude: number, longitude: number) =>
	latitude >= box.south && latitude <= box.north && longitude >= box.west && longitude <= box.east;

export const center = (box: Box): [number, number] => [(box.south + box.north) / 2, (box.west + box.east) / 2];
