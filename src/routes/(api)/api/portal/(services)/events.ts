import { error } from '@sveltejs/kit';
import { findEvent, findEvents } from '$api/api/portal/(repositories)/events';
import { getAreaRow } from '$api/api/portal/(services)/areas';
import { findPlaceName } from '$api/api/portal/(repositories)/places';
import type { CommunityEvent } from '$lib/types/portal/events';
import { sendSuggestion } from '$lib/server/suggestions';
import { formatSuggestionEmail, validateEventInput } from '$lib/utils/portal/events';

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

// uuid: evita ir ao banco com qualquer coisa que chegar na URL.
const EVENT_ID_PATTERN = /^[0-9a-f-]{36}$/i;

export async function getEvent(id: string): Promise<CommunityEvent> {
	const row = EVENT_ID_PATTERN.test(id) ? await findEvent(id) : null;
	if (!row) error(404, 'Evento não encontrado.');
	return toCommunityEvent(row);
}

export async function suggestEvent(input: unknown, clientAddress: string) {
	const result = validateEventInput(input);
	if ('error' in result) error(400, result.error);

	const { placeId } = result.data;
	const placeName = placeId ? await findPlaceName(placeId) : null;
	if (placeId && !placeName) error(400, 'Local não encontrado.');

	await sendSuggestion(formatSuggestionEmail(result.data, placeName), clientAddress);
}
