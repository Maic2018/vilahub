/**
 * Põe o alfinete dos eventos no mapa (latitude/longitude), na ordem do mais preciso ao mais aproximado:
 *   1. local cadastrado (placeId) ou um lugar do mapa com o mesmo nome no bairro ("Cine Santa Tereza");
 *   2. endereço achado no OpenStreetMap (Nominatim, 1 busca por segundo; respostas guardadas em
 *      scripts/geocode-cache.json, então rodar de novo ou em outro banco não repete as buscas);
 *   3. meio da rua (ruas do import:osm);
 *   4. centro do bairro (aproximado; o balão do mapa avisa).
 * npm run geocode:events            eventos de hoje em diante ainda sem alfinete
 * npm run geocode:events -- --all   todos, refazendo os que já têm (ex.: depois de corrigir um endereço)
 * --offline                         sem o OpenStreetMap (só cache, lugares, ruas e bairros)
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';
import { normalizeText } from '../src/lib/utils/portal/places.ts';
import { addressQueries, center, grow, inBox, streetName, venueName, type Box } from './geocode.ts';

const CACHE_FILE = 'scripts/geocode-cache.json';
const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
// Política do Nominatim: no máximo 1 busca por segundo e um User-Agent que identifique o programa.
const NOMINATIM_PAUSE_MS = 1_100;
const USER_AGENT = 'community-events-geocoder/1.0';
const CITY_BOX: Box = { south: -20.06, west: -44.07, north: -19.77, east: -43.85 };
// O endereço pode cair um pouco fora da caixa do bairro (divisa, bairro mal desenhado): ~1,5 km de folga.
const AREA_MARGIN = 0.015;

type Source = 'place' | 'address' | 'street' | 'area';
type Cache = Record<string, [number, number] | null>;

const prisma = new PrismaClient();
const args = new Set(process.argv.slice(2));
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const cache: Cache = existsSync(CACHE_FILE) ? JSON.parse(readFileSync(CACHE_FILE, 'utf8')) : {};
const saveCache = () => writeFileSync(CACHE_FILE, JSON.stringify(Object.fromEntries(Object.entries(cache).sort(([a], [b]) => a.localeCompare(b))), null, '\t') + '\n');
let lastRequest = 0;
let requests = 0;

async function nominatim(query: string): Promise<[number, number] | null> {
	if (query in cache) return cache[query];
	if (args.has('--offline')) return null;
	await sleep(Math.max(0, lastRequest + NOMINATIM_PAUSE_MS - Date.now()));
	lastRequest = Date.now();
	const params = new URLSearchParams({
		q: query,
		format: 'jsonv2',
		limit: '1',
		countrycodes: 'br',
		viewbox: [CITY_BOX.west, CITY_BOX.north, CITY_BOX.east, CITY_BOX.south].join(','),
		bounded: '1'
	});
	const response = await fetch(`${NOMINATIM}?${params}`, { headers: { 'user-agent': USER_AGENT, 'accept-language': 'pt-BR' } });
	if (!response.ok) throw new Error(`OpenStreetMap respondeu ${response.status} para "${query}"`);
	const [found] = (await response.json()) as { lat: string; lon: string }[];
	cache[query] = found ? [Number(found.lat), Number(found.lon)] : null;
	if (++requests % 20 === 0) saveCache();
	return cache[query];
}

async function main() {
	const all = args.has('--all');
	const today = new Date(new Date().toISOString().slice(0, 10));
	const events = await prisma.event.findMany({
		where: { ...(all ? {} : { latitude: null, startsAt: { gte: today } }) },
		select: {
			id: true,
			title: true,
			location: true,
			area: { select: { id: true, name: true, south: true, west: true, north: true, east: true } },
			place: { select: { latitude: true, longitude: true, areas: { select: { area: { select: { id: true, name: true, south: true, west: true, north: true, east: true } } }, take: 1 } } }
		}
	});
	console.log(`${events.length} eventos para pôr no mapa.`);

	// Lugares do mapa por nome (sem acento), para "Cine Santa Tereza, Rua ..." cair no ponto do cinema.
	const places = await prisma.place.findMany({ select: { name: true, latitude: true, longitude: true } });
	const placesByName = Map.groupBy(places, (place) => normalizeText(place.name));

	const counts: Record<Source | 'none', number> = { place: 0, address: 0, street: 0, area: 0, none: 0 };
	for (const [index, event] of events.entries()) {
		const area = event.area ?? event.place?.areas[0]?.area ?? null;
		const near = area ? grow(area, AREA_MARGIN) : CITY_BOX;
		const accept = (point: [number, number] | null | undefined) => point && inBox(CITY_BOX, ...point) && inBox(near, ...point) ? point : null;

		let found: { point: [number, number]; source: Source } | null = event.place ? { point: [event.place.latitude, event.place.longitude], source: 'place' } : null;

		const venue = venueName(event.location);
		const sameName = venue ? (placesByName.get(normalizeText(venue)) ?? []).filter((place) => inBox(near, place.latitude, place.longitude)) : [];
		if (!found && sameName.length === 1) found = { point: [sameName[0].latitude, sameName[0].longitude], source: 'place' };

		for (const query of found ? [] : addressQueries(event.location, area?.name ?? null)) {
			const point = accept(await nominatim(query));
			if (point) {
				found = { point, source: 'address' };
				break;
			}
		}

		const street = !found && streetName(event.location);
		if (street) {
			const rows = await prisma.street.findMany({
				where: { searchName: normalizeText(street), ...(area ? { areas: { some: { areaId: area.id } } } : {}) },
				select: { south: true, west: true, north: true, east: true },
				take: 2
			});
			if (rows.length === 1) found = { point: center(rows[0]), source: 'street' };
		}

		if (!found && area) found = { point: center(area), source: 'area' };

		counts[found?.source ?? 'none']++;
		await prisma.event.update({
			where: { id: event.id },
			data: { latitude: found?.point[0] ?? null, longitude: found?.point[1] ?? null, geocodedFrom: found?.source ?? null }
		});
		if ((index + 1) % 50 === 0) console.log(`  ${index + 1}/${events.length} (${requests} buscas no OpenStreetMap)`);
	}
	saveCache();
	console.log(
		`Pronto: ${counts.place} no local cadastrado, ${counts.address} no endereço, ${counts.street} no meio da rua, ` +
			`${counts.area} no centro do bairro, ${counts.none} sem lugar no mapa (sem endereço nem bairro). ${requests} buscas novas no OpenStreetMap.`
	);
}

main()
	.catch((error) => {
		saveCache();
		console.error(error);
		process.exitCode = 1;
	})
	.finally(() => prisma.$disconnect());
