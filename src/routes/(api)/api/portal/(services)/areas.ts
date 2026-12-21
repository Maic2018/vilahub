import { error } from '@sveltejs/kit';
import { countPlacesByArea, findAreaBySlug, findAreaOutlines, findAreaSummaries } from '$api/api/portal/(repositories)/areas';
import type { AreaDetail, AreaListItem, AreaOutline, AreaSummary } from '$lib/types/portal/areas';
import { memo } from '$lib/server/memo';
import { isAreaKind } from '$lib/utils/portal/areas';

type AreaRow = { slug: string; name: string; kind: string; regional: string | null };

const toSummary = ({ slug, name, kind, regional }: AreaRow): AreaSummary => ({
	slug,
	name,
	kind: isAreaKind(kind) ? kind : 'bairro',
	regional
});

/** Todas as áreas com a quantidade de pontos (seletor, /lugares e sitemap). Guardado em memória: toda página pede. */
export const listAreas = (): Promise<AreaListItem[]> => memo('areas', loadAreas);

async function loadAreas(): Promise<AreaListItem[]> {
	const [areas, counts] = await Promise.all([findAreaSummaries(), countPlacesByArea()]);
	const countById = new Map(counts.map((count) => [count.areaId, count._count._all]));
	return areas.map((area) => ({ ...toSummary(area), placeCount: countById.get(area.id) ?? 0 }));
}

// 5 casas decimais = ~1 m: na cidade toda, as 7 do OSM só engordam a resposta (~25% a mais).
const round = (value: number) => Math.round(value * 1e5) / 1e5;

/** Contornos de todas as áreas, para o mapa de "Toda BH" (já simplificados no import). Guardado em memória. */
export const listAreaOutlines = (): Promise<AreaOutline[]> => memo('area-outlines', loadAreaOutlines);

const loadAreaOutlines = async (): Promise<AreaOutline[]> =>
	(await findAreaOutlines()).map((area) => ({
		...toSummary(area),
		rings: (JSON.parse(area.boundary) as [number, number][][]).map((ring) => ring.map(([latitude, longitude]) => [round(latitude), round(longitude)]))
	}));

export async function getAreaRow(slug: string) {
	const area = await findAreaBySlug(slug);
	if (!area) error(404, 'Bairro ou comunidade não encontrado.');
	return area;
}

export async function getArea(slug: string): Promise<AreaDetail> {
	const { boundary, south, west, north, east, ...area } = await getAreaRow(slug);
	return { ...toSummary(area), rings: JSON.parse(boundary), south, west, north, east };
}
