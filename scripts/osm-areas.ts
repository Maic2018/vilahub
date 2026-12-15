import { isInsideRings } from '../src/lib/utils/portal/geo.ts';
import { normalizeText } from '../src/lib/utils/portal/places.ts';
import { slugify } from '../src/lib/utils/portal/seo.ts';
import { boundaryRings, type OsmElement, type Ring } from './osm-tags.ts';

export type AreaKind = 'bairro' | 'comunidade' | 'aglomerado';

export interface Bounds {
	south: number;
	west: number;
	north: number;
	east: number;
}

export interface ImportedArea extends Bounds {
	osmId: string;
	name: string;
	slug: string;
	kind: AreaKind;
	regional: string | null;
	rings: Ring[];
}

const INFORMAL = new Set(['informal', 'irregular_settlement']);
// ~4 m: some com os vértices redundantes sem mudar o desenho no zoom de rua.
const SIMPLIFY_TOLERANCE_DEGREES = 0.00004;

/** Nome para comparar: sem acento, pontuação e "1ª Seção" ("Vila São Jorge 2ª Seção" → "vila sao jorge"). */
export const baseName = (name: string) =>
	normalizeText(name)
		.replace(/[^a-z0-9]+/g, ' ')
		.replace(/\b\d+ secao\b/g, '')
		.replace(/\s+/g, ' ')
		.trim();

const comparableName = (name: string) => normalizeText(name).replace(/[^a-z0-9]+/g, ' ').trim();

export function boundsOf(rings: Ring[]): Bounds {
	const points = rings.flat();
	return {
		south: Math.min(...points.map(([latitude]) => latitude)),
		west: Math.min(...points.map(([, longitude]) => longitude)),
		north: Math.max(...points.map(([latitude]) => latitude)),
		east: Math.max(...points.map(([, longitude]) => longitude))
	};
}

const isInsideBounds = ([latitude, longitude]: [number, number], bounds: Bounds) =>
	latitude >= bounds.south && latitude <= bounds.north && longitude >= bounds.west && longitude <= bounds.east;

const centerOf = (bounds: Bounds): [number, number] => [(bounds.south + bounds.north) / 2, (bounds.west + bounds.east) / 2];

function ringsOf(element: OsmElement): Ring[] {
	if (element.type === 'relation') return boundaryRings(element);
	const points = element.geometry ?? [];
	return points.length > 3 ? [points.map((point): [number, number] => [point.lat, point.lon])] : [];
}

/**
 * Junta áreas vizinhas num contorno só: aresta que aparece em duas áreas é divisa interna e sai;
 * as que sobram são encadeadas de novo em anéis. Funciona porque o OSM usa os mesmos nós nas divisas.
 */
export function unionRings(rings: Ring[]): Ring[] {
	const pointKey = ([latitude, longitude]: [number, number]) => `${latitude},${longitude}`;
	const edgeKey = (start: [number, number], end: [number, number]) => [pointKey(start), pointKey(end)].sort().join('|');

	const edges = rings.flatMap((ring) => ring.slice(1).map((point, index): [[number, number], [number, number]] => [ring[index], point]));
	const counts = new Map<string, number>();
	for (const [start, end] of edges) counts.set(edgeKey(start, end), (counts.get(edgeKey(start, end)) ?? 0) + 1);
	const outer = edges.filter(([start, end]) => counts.get(edgeKey(start, end)) === 1);

	const edgesAt = new Map<string, number[]>();
	outer.forEach(([start, end], index) => {
		for (const point of [start, end]) (edgesAt.get(pointKey(point)) ?? edgesAt.set(pointKey(point), []).get(pointKey(point))!).push(index);
	});

	const used = new Set<number>();
	const result: Ring[] = [];
	for (let first = 0; first < outer.length; first++) {
		if (used.has(first)) continue;
		used.add(first);
		const ring: Ring = [...outer[first]];
		for (;;) {
			const current = ring[ring.length - 1];
			const next = edgesAt.get(pointKey(current))?.find((index) => !used.has(index));
			if (next === undefined) break;
			used.add(next);
			const [start, end] = outer[next];
			ring.push(pointKey(start) === pointKey(current) ? end : start);
			if (pointKey(ring[ring.length - 1]) === pointKey(ring[0])) break;
		}
		if (ring.length > 3) result.push(ring);
	}
	return result;
}

/** Douglas-Peucker: tira vértices que quase não mudam a forma (o mapa da cidade toda fica bem mais leve). */
export function simplifyRing(ring: Ring, tolerance = SIMPLIFY_TOLERANCE_DEGREES): Ring {
	if (ring.length <= 4) return ring;
	const keep = new Uint8Array(ring.length);
	keep[0] = keep[ring.length - 1] = 1;
	const stack: [number, number][] = [[0, ring.length - 1]];
	while (stack.length) {
		const [first, last] = stack.pop()!;
		const [startY, startX] = ring[first];
		const [endY, endX] = ring[last];
		const length = Math.hypot(endX - startX, endY - startY);
		let farthest = -1;
		let farthestDistance = tolerance;
		for (let index = first + 1; index < last; index++) {
			const [y, x] = ring[index];
			const distance = length
				? Math.abs((endX - startX) * (startY - y) - (startX - x) * (endY - startY)) / length
				: Math.hypot(x - startX, y - startY);
			if (distance > farthestDistance) [farthest, farthestDistance] = [index, distance];
		}
		if (farthest === -1) continue;
		keep[farthest] = 1;
		stack.push([first, farthest], [farthest, last]);
	}
	const simplified = ring.filter((_, index) => keep[index]);
	return simplified.length >= 4 ? simplified : ring;
}

/** Índices das áreas que contêm cada ponto (o retângulo da área filtra antes do teste do contorno). */
export function areasContaining(point: [number, number], areas: Pick<ImportedArea, 'rings' | keyof Bounds>[]) {
	return areas.flatMap((area, index) => (isInsideBounds(point, area) && isInsideRings(point, area.rings) ? [index] : []));
}

function uniqueSlugs(areas: Omit<ImportedArea, 'slug'>[]): ImportedArea[] {
	const used = new Set<string>();
	return areas.map((area) => {
		let slug = slugify(area.name) || 'area';
		if (used.has(slug) && area.regional) slug = `${slug}-${slugify(area.regional)}`;
		for (let counter = 2; used.has(slug); counter++) slug = `${slugify(area.name)}-${counter}`;
		used.add(slug);
		return { ...area, slug };
	});
}

/**
 * Bairros (nível 10), comunidades e aglomerados de uma cidade a partir do OSM.
 * Comunidade = bairro com o mesmo nome de uma área marcada como assentamento informal (ou da lista
 * de conhecidas), mais as áreas informais que não viraram bairro. Aglomerado = união das vilas listadas.
 */
export function buildAreas(
	elements: OsmElement[],
	aglomerados: Record<string, string[]>,
	knownCommunities: string[]
): { areas: ImportedArea[]; missing: string[] } {
	const withRings = (element: OsmElement) => ({ element, name: element.tags!.name!.trim(), rings: ringsOf(element) });
	const named = elements.filter((element) => element.tags?.name?.trim());
	const regionals = named.filter((element) => element.tags?.admin_level === '9').map(withRings);
	const informal = named.filter((element) => INFORMAL.has(element.tags?.residential ?? '')).map(withRings);
	const informalNames = new Set([...informal.map(({ name }) => baseName(name)), ...knownCommunities.map(baseName)]);
	const bairros = named
		.filter((element) => element.type === 'relation' && element.tags?.admin_level === '10')
		.map(withRings)
		.filter(({ rings }) => rings.length);
	const bairroNames = new Set(bairros.map(({ name }) => baseName(name)));

	type Draft = Omit<ImportedArea, 'slug' | 'regional'>;
	const draft = (osmId: string, name: string, kind: AreaKind, rings: Ring[]): Draft => ({ osmId, name, kind, rings, ...boundsOf(rings) });

	const areas: Draft[] = [
		...bairros.map(({ element, name, rings }) =>
			draft(`${element.type}/${element.id}`, name, informalNames.has(baseName(name)) ? 'comunidade' : 'bairro', rings)
		),
		...informal
			.filter(({ name, rings }) => rings.length && !bairroNames.has(baseName(name)))
			.map(({ element, name, rings }) => draft(`${element.type}/${element.id}`, name, 'comunidade', rings))
	];

	const missing: string[] = [];
	for (const [aglomerado, members] of Object.entries(aglomerados)) {
		const candidatesByMember = members.map((member) => ({
			member,
			candidates: areas.filter((area) => area.kind !== 'aglomerado' && comparableName(area.name) === comparableName(member))
		}));
		for (const { member, candidates } of candidatesByMember) if (!candidates.length) missing.push(`${aglomerado}: ${member}`);
		// Nome repetido na cidade (há duas "Vila Nossa Senhora Aparecida"): fica a mais perto das outras vilas.
		const anchors = candidatesByMember.filter(({ candidates }) => candidates.length === 1).map(({ candidates }) => centerOf(candidates[0]));
		const anchor: [number, number] | null = anchors.length
			? [anchors.reduce((sum, [latitude]) => sum + latitude, 0) / anchors.length, anchors.reduce((sum, [, longitude]) => sum + longitude, 0) / anchors.length]
			: null;
		const chosen = candidatesByMember.flatMap(({ candidates }) => {
			if (candidates.length <= 1 || !anchor) return candidates.slice(0, 1);
			const distance = (area: Draft) => Math.hypot(centerOf(area)[0] - anchor[0], centerOf(area)[1] - anchor[1]);
			return [candidates.reduce((best, area) => (distance(area) < distance(best) ? area : best))];
		});
		if (!chosen.length) continue;
		for (const area of chosen) area.kind = 'comunidade'; // vila de aglomerado é comunidade, mesmo sem a tag de favela no OSM
		areas.push(draft(`aglomerado/${slugify(aglomerado)}`, aglomerado, 'aglomerado', unionRings(chosen.flatMap((area) => area.rings))));
	}

	const regionalOf = (area: Draft) => regionals.find(({ rings }) => isInsideRings(centerOf(area), rings))?.name ?? null;
	const simplified = areas.map((area) => ({ ...area, regional: regionalOf(area), rings: area.rings.map((ring) => simplifyRing(ring)) }));
	return { areas: uniqueSlugs(simplified.sort((first, second) => first.name.localeCompare(second.name, 'pt-BR'))), missing };
}

export interface StreetRow extends Bounds {
	name: string;
	searchName: string;
	/** Bairro onde está a maior parte da rua (para mostrar na busca). */
	neighborhood: string | null;
	areaIndexes: number[];
}

/**
 * Ruas da cidade só com nome e limites de cada trecho (leve para a cidade toda). Cada trecho cai nas
 * áreas que contêm o seu meio; a rua junta os trechos de mesmo nome.
 * shortcut: trecho longo que cruza duas áreas conta só para a do meio dele.
 */
export function cityStreetRows(ways: OsmElement[], areas: ImportedArea[]): StreetRow[] {
	const byName = new Map<string, StreetRow & { bairroCounts: Map<string, number> }>();
	for (const way of ways) {
		const name = way.tags?.name?.trim();
		if (!name || !way.bounds) continue;
		const { minlat, minlon, maxlat, maxlon } = way.bounds;
		const inside = areasContaining([(minlat + maxlat) / 2, (minlon + maxlon) / 2], areas);
		const row = byName.get(name) ?? {
			name,
			searchName: normalizeText(name),
			neighborhood: null,
			areaIndexes: [],
			south: minlat,
			west: minlon,
			north: maxlat,
			east: maxlon,
			bairroCounts: new Map<string, number>()
		};
		Object.assign(row, {
			south: Math.min(row.south, minlat),
			west: Math.min(row.west, minlon),
			north: Math.max(row.north, maxlat),
			east: Math.max(row.east, maxlon),
			areaIndexes: [...new Set([...row.areaIndexes, ...inside])]
		});
		for (const index of inside)
			if (areas[index].kind === 'bairro') row.bairroCounts.set(areas[index].name, (row.bairroCounts.get(areas[index].name) ?? 0) + 1);
		byName.set(name, row);
	}
	return [...byName.values()].map(({ bairroCounts, ...row }) => ({
		...row,
		neighborhood: [...bairroCounts].sort((first, second) => second[1] - first[1])[0]?.[0] ?? null
	}));
}

const GRID_DEGREES = 0.002; // ~200 m
const STREET_MARGIN_DEGREES = 0.0003; // ~30 m: o ponto fica na calçada, fora da caixa de uma rua reta

/**
 * Rua de um ponto sem endereço no OSM: a menor caixa de trecho de rua que contém o ponto (com folga).
 * Índice em grade para a cidade toda (dezenas de milhares de pontos x trechos).
 * shortcut: em esquinas pode escolher a rua vizinha; o endereço do OSM, quando existe, tem prioridade.
 */
export function streetFinder(ways: OsmElement[]) {
	const cells = new Map<string, { name: string; bounds: Bounds; area: number }[]>();
	const cell = (latitude: number, longitude: number) => `${Math.floor(latitude / GRID_DEGREES)},${Math.floor(longitude / GRID_DEGREES)}`;
	for (const way of ways) {
		const name = way.tags?.name?.trim();
		if (!name || !way.bounds) continue;
		const bounds = {
			south: way.bounds.minlat - STREET_MARGIN_DEGREES,
			west: way.bounds.minlon - STREET_MARGIN_DEGREES,
			north: way.bounds.maxlat + STREET_MARGIN_DEGREES,
			east: way.bounds.maxlon + STREET_MARGIN_DEGREES
		};
		const entry = { name, bounds, area: (bounds.north - bounds.south) * (bounds.east - bounds.west) };
		for (let latitude = Math.floor(bounds.south / GRID_DEGREES); latitude <= Math.floor(bounds.north / GRID_DEGREES); latitude++)
			for (let longitude = Math.floor(bounds.west / GRID_DEGREES); longitude <= Math.floor(bounds.east / GRID_DEGREES); longitude++) {
				const key = `${latitude},${longitude}`;
				(cells.get(key) ?? cells.set(key, []).get(key)!).push(entry);
			}
	}
	return (latitude: number, longitude: number) =>
		(cells.get(cell(latitude, longitude)) ?? [])
			.filter(({ bounds }) => isInsideBounds([latitude, longitude], bounds))
			.reduce<{ name: string; area: number } | null>((best, entry) => (!best || entry.area < best.area ? entry : best), null)?.name ?? null;
}
