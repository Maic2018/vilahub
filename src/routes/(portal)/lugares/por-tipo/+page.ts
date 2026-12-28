import { error } from '@sveltejs/kit';
import type { MapEvent } from '$lib/types/portal/events';
import type { EventTheme } from '$lib/types/portal/places';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
	const response = await fetch('/api/portal/places?types=1');
	if (!response.ok) error(502, 'Não foi possível carregar os tipos de lugar.');
	const counts: Record<string, number> = await response.json();
	// Corrida, Natal e Réveillon: quantos eventos com alfinete de hoje em diante (falhou: os cartões de evento não aparecem).
	const events: MapEvent[] = await fetch('/api/portal/events?map=1')
		.then((result) => (result.ok ? result.json() : []))
		.catch(() => []);
	const eventCounts: Record<EventTheme, number> = { run: 0, christmas: 0, newYear: 0 };
	for (const event of events) for (const theme of event.themes) eventCounts[theme]++;
	return { counts, eventCounts };
};
