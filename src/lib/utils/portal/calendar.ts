import type { CommunityEvent } from '$lib/types/portal/events';
import { dateKey, hasKnownTime } from './events.ts';
import { SITE_NAME, slugify } from './seo.ts';

// Os eventos não têm horário de fim; 2 horas é um palpite razoável para a agenda reservar o espaço.
const DEFAULT_DURATION_MS = 2 * 60 * 60 * 1000;
const ONE_DAY_MS = 24 * 60 * 60 * 1000;
const CITY = 'Belo Horizonte - MG';

type CalendarEvent = Pick<CommunityEvent, 'id' | 'title' | 'description' | 'startsAt' | 'location' | 'place'>;

/** 2026-12-16T13:00:00.000Z → 20261216T130000Z (formato das agendas). */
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

/** Texto de um campo do .ics: barra, ponto e vírgula, vírgula e quebra de linha precisam de escape. */
const icsText = (text: string) => text.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Linhas do .ics têm no máximo 75 caracteres; as continuações começam com espaço. */
function foldLine(line: string) {
	const chars = [...line];
	const pieces = [chars.slice(0, 75).join('')];
	for (let index = 75; index < chars.length; index += 74) pieces.push(chars.slice(index, index + 74).join(''));
	return pieces.join('\r\n ');
}

/** Arquivo .ics de um evento: no iPhone e no Android abre direto o "adicionar à agenda". */
export function eventCalendarFile(event: CalendarEvent, pageUrl: string, now = new Date()) {
	const { allDay, start, end } = calendarTimes(event.startsAt);
	const when = allDay ? [`DTSTART;VALUE=DATE:${start}`, `DTEND;VALUE=DATE:${end}`] : [`DTSTART:${start}`, `DTEND:${end}`];
	const lines = [
		'BEGIN:VCALENDAR',
		'VERSION:2.0',
		`PRODID:-//${SITE_NAME}//Mural de eventos//PT`,
		'CALSCALE:GREGORIAN',
		'METHOD:PUBLISH',
		'BEGIN:VEVENT',
		`UID:${event.id}@mundalera.com.br`,
		`DTSTAMP:${utcStamp(now)}`,
		...when,
		`SUMMARY:${icsText(event.title)}`,
		`LOCATION:${icsText(eventPlace(event))}`,
		`DESCRIPTION:${icsText(eventNotes(event, pageUrl))}`,
		`URL:${pageUrl}`,
		'END:VEVENT',
		'END:VCALENDAR'
	];
	return lines.map(foldLine).join('\r\n') + '\r\n';
}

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

/** Nome do arquivo baixado: "visita-do-papai-noel.ics". */
export const calendarFileName = (title: string) => `${slugify(title).slice(0, 60) || 'evento'}.ics`;
