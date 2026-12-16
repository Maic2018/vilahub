import type { CommunityEvent } from '$lib/types/portal/events';
import { dateKey, hasKnownTime } from './events.ts';
import { SITE_NAME } from './seo.ts';

// Os eventos não têm horário de fim; 2 horas é um palpite razoável para a agenda reservar o espaço.
const DEFAULT_DURATION_MS = 2 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const CITY = 'Belo Horizonte - MG';

type CalendarEvent = Pick<CommunityEvent, 'title' | 'description' | 'startsAt' | 'location' | 'place'>;

/** 2026-12-16T13:00:00.000Z → 20261216T130000Z (formato do Google Agenda). */
const utcStamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** Dia inteiro (sem horário informado) ou início/fim em UTC. */
function calendarTimes(startsAt: string): { allDay: boolean; start: string; end: string } {
	const start = new Date(startsAt);
	if (!hasKnownTime(startsAt)) {
		const day = dateKey(start);
		// Meio-dia UTC do dia seguinte cai no dia seguinte em qualquer fuso do Brasil.
		const nextDay = dateKey(new Date(Date.parse(`${day}T12:00:00Z`) + ONE_DAY_MS));
		return { allDay: true, start: day.replace(/-/g, ''), end: nextDay.replace(/-/g, '') };
	}
	return { allDay: false, start: utcStamp(start), end: utcStamp(new Date(start.getTime() + DEFAULT_DURATION_MS)) };
}

const eventPlace = (event: CalendarEvent) => [event.place?.name, event.location, CITY].filter(Boolean).join(', ');

const eventNotes = (event: CalendarEvent, pageUrl: string) =>
	[event.description, `Visto no ${SITE_NAME}: ${pageUrl}`].filter(Boolean).join('\n\n');

/** Link que abre o Google Agenda com o evento já preenchido. */
export function googleCalendarUrl(event: CalendarEvent, pageUrl: string) {
	const { start, end } = calendarTimes(event.startsAt);
	const params = new URLSearchParams({
		action: 'TEMPLATE',
		text: event.title,
		dates: `${start}/${end}`,
		details: eventNotes(event, pageUrl),
		location: eventPlace(event),
		ctz: 'America/Sao_Paulo'
	});
	return `https://calendar.google.com/calendar/render?${params}`;
}

