import { error } from '@sveltejs/kit';
import { findEvents, findEventsByIdPrefix, findMapEvents, type DateRange } from '$api/api/portal/(repositories)/events';
import { getAreaRow } from '$api/api/portal/(services)/areas';
import { findPlaceName } from '$api/api/portal/(repositories)/places';
import type { CommunityEvent, MapEvent } from '$lib/types/portal/events';
import { eventThemes } from '$lib/utils/portal/eventThemes';
import { memo } from '$lib/server/memo';
import { sendSuggestion } from '$lib/server/suggestions';
import { formatSuggestionEmail, hasHappened, validateEventInput } from '$lib/utils/portal/events';

type EventRow = Awaited<ReturnType<typeof findEvents>>[number];

const toCommunityEvent = ({ placeId: _placeId, areaId: _areaId, createdAt: _createdAt, place, area, ...event }: EventRow): CommunityEvent => ({
	...event,
	startsAt: event.startsAt.toISOString(),
	place: place && { id: place.id, name: place.name },
	area: area ?? place?.areas[0]?.area ?? null
});

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** "2026-12-31" → começo (from) ou fim (to) desse dia em BH; inválido = sem limite. */
function dayBoundary(day: string | null, end: boolean) {
	if (!day || !DAY_PATTERN.test(day)) return undefined;
	const date = new Date(`${day}T${end ? '23:59:59.999' : '00:00:00'}-03:00`);
	return Number.isNaN(date.getTime()) ? undefined : date;
}

/** Eventos de uma área (sem área = cidade toda); from/to (AAAA-MM-DD) limitam aos dias que o mural mostra. */
export async function listEvents(areaSlug: string | null, from: string | null = null, to: string | null = null): Promise<CommunityEvent[]> {
	const areaId = areaSlug ? (await getAreaRow(areaSlug)).id : null;
	const range: DateRange = { from: dayBoundary(from, false), to: dayBoundary(to, true) };
	return (await findEvents(areaId, range)).map(toCommunityEvent);
}

// Desde o começo do dia em BH (UTC−3), para o evento de hoje cedo continuar no mapa até o fim do dia.
const startOfTodayInBh = (now = new Date()) => new Date(`${new Date(now.getTime() - 3 * 3_600_000).toISOString().slice(0, 10)}T00:00:00-03:00`);

/** Eventos com tema (corrida, Natal, Réveillon) e alfinete, de hoje em diante: os filtros de evento do mapa. */
// Guardado em memória por área e por dia (o "de hoje em diante" muda à meia-noite).
export const listMapEvents = (areaSlug: string | null): Promise<MapEvent[]> =>
	memo(`map-events:${areaSlug ?? ''}:${startOfTodayInBh().toISOString()}`, () => loadMapEvents(areaSlug));

async function loadMapEvents(areaSlug: string | null): Promise<MapEvent[]> {
	const areaId = areaSlug ? (await getAreaRow(areaSlug)).id : null;
	const rows = await findMapEvents(areaId, startOfTodayInBh());
	return rows.flatMap(({ description, geocodedFrom, latitude, longitude, area, place, startsAt, ...event }) => {
		const themes = eventThemes({ title: event.title, description });
		if (!themes.length || latitude === null || longitude === null) return [];
		return [{
			...event,
			startsAt: startsAt.toISOString(),
			latitude,
			longitude,
			approximate: geocodedFrom === 'street' || geocodedFrom === 'area',
			areaName: area?.name ?? place?.areas[0]?.area.name ?? null,
			themes
		}];
	});
}

const ID_PREFIX_PATTERN = /^[0-9a-f-]{8,36}$/;
const MAX_RELATED = 6;

/** Página do evento (pelo começo do id, que vai no link) e os próximos eventos da mesma área. */
export async function getEventPage(idPrefix: string) {
	if (!ID_PREFIX_PATTERN.test(idPrefix)) error(404, 'Evento não encontrado.');
	const [row] = await findEventsByIdPrefix(idPrefix);
	if (!row) error(404, 'Evento não encontrado.');
	const event = toCommunityEvent(row);
	// Só os próximos (antes carregava todos os eventos da área, ou da cidade toda, a cada página de evento).
	const related = (await findEvents(event.area ? (await getAreaRow(event.area.slug)).id : null, { from: startOfTodayInBh() }, MAX_RELATED + 1))
		.map(toCommunityEvent)
		.filter((other) => other.id !== event.id && !hasHappened(other.startsAt))
		.slice(0, MAX_RELATED);
	return { event, related };
}

export async function suggestEvent(input: unknown, clientAddress: string) {
	const result = validateEventInput(input);
	if ('error' in result) error(400, result.error);

	const { placeId } = result.data;
	const placeName = placeId ? await findPlaceName(placeId) : null;
	if (placeId && !placeName) error(400, 'Local não encontrado.');

	await sendSuggestion(formatSuggestionEmail(result.data, placeName), clientAddress);
}
