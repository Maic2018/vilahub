import { error } from '@sveltejs/kit';
import { findEvents, findEventsByIdPrefix } from '$api/api/portal/(repositories)/events';
import { getAreaRow } from '$api/api/portal/(services)/areas';
import { findPlaceName } from '$api/api/portal/(repositories)/places';
import type { CommunityEvent } from '$lib/types/portal/events';
import { sendSuggestion } from '$lib/server/suggestions';
import { formatSuggestionEmail, hasHappened, validateEventInput } from '$lib/utils/portal/events';

type EventRow = Awaited<ReturnType<typeof findEvents>>[number];

const toCommunityEvent = ({ placeId: _placeId, areaId: _areaId, createdAt: _createdAt, place, area, ...event }: EventRow): CommunityEvent => ({
	...event,
	startsAt: event.startsAt.toISOString(),
	place: place && { id: place.id, name: place.name },
	area: area ?? place?.areas[0]?.area ?? null
});

/** Eventos de uma área (sem área = cidade toda). */
export async function listEvents(areaSlug: string | null): Promise<CommunityEvent[]> {
	const areaId = areaSlug ? (await getAreaRow(areaSlug)).id : null;
	return (await findEvents(areaId)).map(toCommunityEvent);
}

const ID_PREFIX_PATTERN = /^[0-9a-f-]{8,36}$/;
const MAX_RELATED = 6;

/** Página do evento (pelo começo do id, que vai no link) e os próximos eventos da mesma área. */
export async function getEventPage(idPrefix: string) {
	if (!ID_PREFIX_PATTERN.test(idPrefix)) error(404, 'Evento não encontrado.');
	const [row] = await findEventsByIdPrefix(idPrefix);
	if (!row) error(404, 'Evento não encontrado.');
	const event = toCommunityEvent(row);
	const related = (await findEvents(event.area ? (await getAreaRow(event.area.slug)).id : null))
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
