import { PrismaClient } from '@prisma/client';
import { normalizeText } from '../src/lib/utils/portal/places.ts';
import { AGLOMERADOS, KNOWN_COMMUNITIES } from './aglomerados.ts';
import { areasContaining, buildAreas, cityStreetRows, streetFinder, type ImportedArea } from './osm-areas.ts';
import { matchManualPlaces, possibleDuplicates, removeDuplicates, toPlace, type ImportedPlace, type OsmElement } from './osm-tags.ts';

const DEFAULT_CITY = 'Belo Horizonte';
const USER_AGENT = 'mundalera-import/0.2';
// O servidor principal vive lotado; o segundo é espelho público do mesmo dado.
const OVERPASS_URLS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'];
const RETRY_DELAYS_MS = [0, 10_000, 30_000, 60_000];
// Ciclovias e trilhas têm nome no OSM mas não servem de endereço.
const NON_STREET_HIGHWAYS = 'cycleway|footway|path|steps|track|bridleway|corridor';
const POI_KEYS = ['amenity', 'shop', 'craft', 'office', 'tourism', 'historic', 'leisure', 'healthcare', 'club'];
// SQLite + Prisma: gravar em lotes dentro de transação é muito mais rápido que um por um.
const BATCH_SIZE = 500;

const sleep = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function overpass(label: string, query: string): Promise<OsmElement[]> {
	for (const delay of RETRY_DELAYS_MS) {
		await sleep(delay);
		for (const url of OVERPASS_URLS) {
			const response = await fetch(url, {
				method: 'POST',
				headers: { 'User-Agent': USER_AGENT },
				body: new URLSearchParams({ data: query })
			}).catch(() => null);
			// Lotado, o Overpass às vezes responde 200 com uma página de erro em XML: conta como ocupado.
			const elements = response?.ok ? await response.json().then((body) => body.elements as OsmElement[], () => null) : null;
			if (elements) {
				console.log(`${label}: ${elements.length} elementos`);
				return elements;
			}
			console.log(`${label}: Overpass ocupado (${response?.status ?? 'sem resposta'}) em ${new URL(url).host}, tentando de novo...`);
		}
	}
	throw new Error('Overpass indisponível. Tente novamente mais tarde.');
}

const cityArea = (city: string) => `area["name"="${city}"]["admin_level"="8"]->.city;`;

// Regionais (nível 9), bairros (nível 10) e áreas marcadas como favela/assentamento informal, com geometria.
const areasQuery = (city: string) =>
	`[out:json][timeout:300];${cityArea(city)}(rel(area.city)["boundary"="administrative"]["admin_level"~"^(9|10)$"];` +
	`way(area.city)["residential"~"^(informal|irregular_settlement)$"]["name"];rel(area.city)["residential"~"^(informal|irregular_settlement)$"]["name"];);out geom;`;

const placesQuery = (city: string) =>
	`[out:json][timeout:300];${cityArea(city)}(${POI_KEYS.map((key) => `nwr(area.city)["name"]["${key}"];`).join('')});out center tags;`;

// Ruas só com nome e limites de cada trecho (bb): leve o bastante para a cidade inteira.
const streetsQuery = (city: string) =>
	`[out:json][timeout:300];${cityArea(city)}way(area.city)["highway"]["name"]["highway"!~"^(${NON_STREET_HIGHWAYS})$"];out tags bb;`;

const searchTextOf = (place: Pick<ImportedPlace, 'name' | 'description' | 'address'>) =>
	normalizeText([place.name, place.description, place.address].filter(Boolean).join(' '));

async function inBatches<T>(items: T[], save: (batch: T[]) => Promise<unknown>) {
	for (let start = 0; start < items.length; start += BATCH_SIZE) await save(items.slice(start, start + BATCH_SIZE));
}

async function main() {
	const city = process.argv[2] ?? DEFAULT_CITY;
	console.log(`Importando ${city} do OpenStreetMap (leva alguns minutos)...`);

	const { areas, missing } = buildAreas(await overpass('Bairros e comunidades', areasQuery(city)), AGLOMERADOS, KNOWN_COMMUNITIES);
	for (const name of missing) console.log(`Aglomerado: vila não encontrada no OSM → ${name} (corrija em scripts/aglomerados.ts)`);
	const streetWays = await overpass('Ruas', streetsQuery(city));
	const poiElements = await overpass('Pontos', placesQuery(city));

	const findStreet = streetFinder(streetWays);
	const places = removeDuplicates(poiElements.map(toPlace).filter((place) => place !== null)).map((place) => ({
		...place,
		address: place.address ?? findStreet(place.latitude, place.longitude)
	}));
	const streetRows = cityStreetRows(streetWays, areas);

	const prisma = new PrismaClient();
	try {
		const areaIds = await saveAreas(prisma, areas);
		await savePlaces(prisma, places);
		await saveStreets(prisma, city, streetRows, areaIds);
		await linkPlacesToAreas(prisma, areas, areaIds);
	} finally {
		await prisma.$disconnect();
	}

	const countByKind = Object.groupBy(areas, (area) => area.kind);
	console.log(
		`${areas.length} áreas: ${countByKind.bairro?.length ?? 0} bairros, ${countByKind.comunidade?.length ?? 0} comunidades, ${countByKind.aglomerado?.length ?? 0} aglomerados.`
	);
	console.log(`${places.length} pontos salvos (${poiElements.length} encontrados), ${places.filter((place) => !place.address).length} sem rua.`);
	console.log(`${streetRows.length} ruas salvas.`);
}

/** Atualiza pelo osmId (id estável para os eventos) e apaga as áreas que sumiram do OSM. */
async function saveAreas(prisma: PrismaClient, areas: ImportedArea[]) {
	const ids: string[] = [];
	// Slug é único: troca por um temporário antes, senão a troca de slug entre duas áreas colide no meio do caminho.
	const existing = await prisma.area.findMany({ select: { id: true, osmId: true } });
	await prisma.$transaction(existing.map(({ id }) => prisma.area.update({ where: { id }, data: { slug: `tmp-${id}` } })));
	for (const { rings, ...area } of areas) {
		const data = { ...area, boundary: JSON.stringify(rings) };
		const saved = await prisma.area.upsert({ where: { osmId: area.osmId }, create: data, update: data, select: { id: true } });
		ids.push(saved.id);
	}
	await prisma.area.deleteMany({ where: { id: { notIn: ids } } });
	return ids;
}

async function savePlaces(prisma: PrismaClient, places: ImportedPlace[]) {
	// Cadastro manual que agora existe no OSM passa a usar os dados do OSM (o OSM tem preferência).
	// Só casa com pontos do OSM que ainda não estão no banco, para não repetir o osmId (é único).
	const known = new Set((await prisma.place.findMany({ where: { osmId: { not: null } }, select: { osmId: true } })).map((place) => place.osmId));
	const manual = await prisma.place.findMany({ where: { osmId: null } });
	const matches = matchManualPlaces(places.filter((place) => !known.has(place.osmId)), manual);

	// shortcut: reimportar sobrescreve edições feitas no Prisma Studio nos pontos vindos do OSM.
	await inBatches(places, (batch) =>
		prisma.$transaction(
			batch.map((place) => {
				const data = { ...place, searchText: searchTextOf(place) };
				const manualId = matches.get(place.osmId);
				return manualId
					? prisma.place.update({ where: { id: manualId }, data })
					: prisma.place.upsert({ where: { osmId: place.osmId }, create: data, update: data });
			})
		)
	);
	// Cadastros manuais também entram na busca da cidade toda.
	const unmatched = manual.filter((place) => !new Set(matches.values()).has(place.id));
	await prisma.$transaction(unmatched.map((place) => prisma.place.update({ where: { id: place.id }, data: { searchText: searchTextOf(place) } })));

	for (const id of matches.values()) console.log(`Agora no OSM: ${manual.find((place) => place.id === id)?.name}`);
	for (const { manual: manualName, osm } of possibleDuplicates(places, unmatched))
		console.log(`Possível duplicado: "${manualName}" (manual) e "${osm}" (OSM). Confira no Prisma Studio.`);
	console.log(`Cadastros manuais: ${matches.size} passaram a vir do OSM, ${unmatched.length} continuam só no banco.`);
}

// As ruas só vêm do OSM (ninguém edita à mão), então dá para trocar a lista inteira da cidade.
async function saveStreets(prisma: PrismaClient, city: string, rows: ReturnType<typeof cityStreetRows>, areaIds: string[]) {
	await prisma.street.deleteMany({ where: { city } });
	const withIds = rows.map(({ areaIndexes, ...street }) => ({ street: { ...street, id: crypto.randomUUID(), city }, areaIndexes }));
	await inBatches(withIds, (batch) => prisma.street.createMany({ data: batch.map(({ street }) => street) }));
	const links = withIds.flatMap(({ street, areaIndexes }) => areaIndexes.map((index) => ({ streetId: street.id, areaId: areaIds[index] })));
	await inBatches(links, (batch) => prisma.streetArea.createMany({ data: batch }));
}

// Todos os pontos do banco (do OSM e manuais) ganham as áreas onde caem.
async function linkPlacesToAreas(prisma: PrismaClient, areas: ImportedArea[], areaIds: string[]) {
	const all = await prisma.place.findMany({ select: { id: true, latitude: true, longitude: true } });
	const links = all.flatMap((place) =>
		areasContaining([place.latitude, place.longitude], areas).map((index) => ({ placeId: place.id, areaId: areaIds[index] }))
	);
	await prisma.placeArea.deleteMany();
	await inBatches(links, (batch) => prisma.placeArea.createMany({ data: batch }));
	console.log(`${new Set(links.map((link) => link.placeId)).size} de ${all.length} pontos dentro de alguma área.`);
}

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
