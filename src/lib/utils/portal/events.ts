import type { CommunityEvent, EventPeriod, NewEvent } from '$lib/types/portal/events';
import { optionalText, STREET_MAX_LENGTH, validateAddress } from './address.ts';
import { normalizeText } from './places.ts';

const TIME_ZONE = 'America/Sao_Paulo';

export const PERIODS: { key: EventPeriod; label: string }[] = [
	{ key: 'week', label: 'Esta semana' },
	{ key: 'month', label: 'Este mês' },
	{ key: 'nextMonth', label: 'Próximo mês' },
	{ key: 'year', label: 'Este ano' }
];

const DATE_KEY_FORMAT = new Intl.DateTimeFormat('en-CA', {
	timeZone: TIME_ZONE,
	year: 'numeric',
	month: '2-digit',
	day: '2-digit'
});

// "AAAA-MM-DD" no fuso de BH: comparar prefixos resolve dia, mês e ano sem depender do fuso do servidor.
export const dateKey = (date: Date) => DATE_KEY_FORMAT.format(date);

const PERIOD_KEY_LENGTH = { month: 7, year: 4 };
const ONE_DAY_MS = 24 * 60 * 60 * 1000;

// Semana de domingo a sábado, como no calendário brasileiro, calculada sobre a data de BH
// (não sobre o fuso do servidor).
function weekRange(now: Date) {
	const today = new Date(`${dateKey(now)}T00:00:00Z`);
	const sunday = new Date(today.getTime() - today.getUTCDay() * ONE_DAY_MS); // getUTCDay(): domingo = 0
	const saturday = new Date(sunday.getTime() + 6 * ONE_DAY_MS);
	const isoDay = (date: Date) => date.toISOString().slice(0, 10);
	return { start: isoDay(sunday), end: isoDay(saturday) };
}

/** "AAAA-MM" do mês seguinte ao de hoje em BH (dezembro → janeiro do ano seguinte). */
function nextMonthKey(now: Date) {
	const [year, month] = dateKey(now).split('-').map(Number);
	return month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, '0')}`;
}

/**
 * Dias (AAAA-MM-DD, em BH) que as abas do mural podem mostrar: a semana, o ano e o mês que vem. Na virada do
 * ano a semana e o próximo mês passam para o ano vizinho. O mural só carrega isso.
 */
export function muralRange(now = new Date()) {
	const week = weekRange(now);
	const year = dateKey(now).slice(0, 4);
	const first = `${year}-01-01`;
	const [nextYear, nextMonth] = nextMonthKey(now).split('-').map(Number);
	// Dia 0 do mês depois do próximo = último dia do próximo mês.
	const nextMonthEnd = new Date(Date.UTC(nextYear, nextMonth, 0)).toISOString().slice(0, 10);
	const last = [`${year}-12-31`, week.end, nextMonthEnd].sort().at(-1)!;
	return { from: week.start < first ? week.start : first, to: last };
}

export function isInPeriod(startsAt: string, period: EventPeriod, now = new Date()) {
	const eventKey = dateKey(new Date(startsAt));
	if (period === 'week') {
		const { start, end } = weekRange(now);
		return eventKey >= start && eventKey <= end;
	}
	if (period === 'nextMonth') return eventKey.slice(0, 7) === nextMonthKey(now);
	const length = PERIOD_KEY_LENGTH[period];
	return eventKey.slice(0, length) === dateKey(now).slice(0, length);
}

/** Busca do mural: todas as palavras, sem acento, em título, descrição, local, lugar ou área ("funk serra"). */
export function matchesEventSearch(
	event: Pick<CommunityEvent, 'title' | 'description' | 'location' | 'place' | 'area'>,
	search: string
) {
	const words = normalizeText(search).split(/\s+/).filter(Boolean);
	const text = normalizeText([event.title, event.description, event.location, event.place?.name, event.area?.name].filter(Boolean).join(' '));
	return words.every((word) => text.includes(word));
}

export const hasHappened = (startsAt: string, now = new Date()) => dateKey(new Date(startsAt)) < dateKey(now);

const DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', {
	timeZone: TIME_ZONE,
	weekday: 'short',
	day: 'numeric',
	month: 'long',
	year: 'numeric'
});
const TIME_FORMAT = new Intl.DateTimeFormat('pt-BR', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' });

// Evento sem horário é gravado à meia-noite em ponto (00:00:00) em BH. Meia-noite de verdade (missa, virada)
// é gravada às 00:00:01: o segundo a mais não aparece em lugar nenhum e diz "o horário é este mesmo".
// O fuso de BH tem horas inteiras, então o segundo em UTC é o mesmo de BH.
const isUnknownTime = (date: Date) => TIME_FORMAT.format(date) === '00:00' && date.getUTCSeconds() === 0;

export const hasKnownTime = (startsAt: string) => !isUnknownTime(new Date(startsAt));

export function formatEventDate(startsAt: string) {
	const date = new Date(startsAt);
	const day = DATE_FORMAT.format(date);
	return isUnknownTime(date) ? day : `${day} · ${TIME_FORMAT.format(date)}`;
}

const PARTS_FORMAT = new Intl.DateTimeFormat('pt-BR', { timeZone: TIME_ZONE, weekday: 'short', day: 'numeric', month: 'short' });

/** Pedaços da data para o "cartaz" do mural: { weekday: 'qua', day: '16', month: 'dez', time: '10h' }. */
export function eventDateParts(startsAt: string, now = new Date()) {
	const date = new Date(startsAt);
	const part = (type: Intl.DateTimeFormatPartTypes) =>
		PARTS_FORMAT.formatToParts(date)
			.find((piece) => piece.type === type)
			?.value.replace('.', '') ?? '';
	const [hours, minutes] = TIME_FORMAT.format(date).split(':');
	const time = isUnknownTime(date) ? null : `${Number(hours)}h${minutes === '00' ? '' : minutes}`;
	return { weekday: part('weekday'), day: part('day'), month: part('month'), time, today: dateKey(date) === dateKey(now) };
}

const LONG_DATE_FORMAT = new Intl.DateTimeFormat('pt-BR', { timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const LONG_DATE_NO_YEAR = new Intl.DateTimeFormat('pt-BR', { timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long' });

/** "terça-feira, 16 de dezembro de 2026, às 10h" (sem horário conhecido, só a data). Sem o ano: para mensagens. */
export function eventLongDate(startsAt: string, { year = true } = {}) {
	const { time } = eventDateParts(startsAt);
	const date = (year ? LONG_DATE_FORMAT : LONG_DATE_NO_YEAR).format(new Date(startsAt));
	return time ? `${date}, às ${time}` : date;
}

export const EVENT_LIMITS = { title: 120, description: 1000, street: STREET_MAX_LENGTH, location: 200 } as const;
const MIN_YEAR = 2000;
const MAX_YEARS_AHEAD = 5;

export function validateEventInput(input: unknown, now = new Date()): { data: NewEvent } | { error: string } {
	if (typeof input !== 'object' || input === null) return { error: 'Dados inválidos.' };
	const fields = input as Record<string, unknown>;

	const title = optionalText(fields.title);
	if (!title || title.length < 3) return { error: 'Informe um título com pelo menos 3 letras.' };
	if (title.length > EVENT_LIMITS.title) return { error: `O título pode ter até ${EVENT_LIMITS.title} caracteres.` };

	const description = optionalText(fields.description);
	if (description && description.length > EVENT_LIMITS.description)
		return { error: `A descrição pode ter até ${EVENT_LIMITS.description} caracteres.` };

	const address = validateAddress(fields);
	if ('error' in address) return { error: address.error };
	const { neighborhood, street } = address;

	const location = optionalText(fields.location);
	if (location && location.length > EVENT_LIMITS.location)
		return { error: `O local pode ter até ${EVENT_LIMITS.location} caracteres.` };

	const startsAt = new Date(typeof fields.startsAt === 'string' ? fields.startsAt : NaN);
	const year = startsAt.getUTCFullYear();
	if (Number.isNaN(startsAt.getTime()) || year < MIN_YEAR || year > now.getUTCFullYear() + MAX_YEARS_AHEAD)
		return { error: 'Informe uma data válida.' };

	return { data: { title, description, startsAt, neighborhood, street, location, placeId: optionalText(fields.placeId) } };
}

// Quebras de linha no assunto viram espaço: o título vem do público e não pode injetar cabeçalhos no email.
const singleLine = (text: string) => text.replace(/\s+/g, ' ').trim();

export function formatSuggestionEmail(event: NewEvent, placeName: string | null) {
	const startsAt = event.startsAt.toISOString();
	const fullLocation = [event.street, event.location, event.neighborhood].filter(Boolean).join(' - ');
	const lines = [
		'Nova sugestão de evento enviada pelo mural da Mundalera.',
		'',
		`Título: ${event.title}`,
		`Data: ${formatEventDate(startsAt)}`,
		`Ponto do mapa: ${placeName ?? '-'}`,
		`Bairro: ${event.neighborhood}`,
		`Rua: ${event.street ?? '-'}`,
		`Detalhe do local: ${event.location ?? '-'}`,
		`Descrição: ${event.description ?? '-'}`,
		'',
		'Para publicar, cadastre em Event pelo Prisma Studio (npm run studio):',
		`startsAt = ${startsAt}`,
		`location = ${fullLocation}`,
		`placeId = ${event.placeId ?? '(vazio)'}`
	];
	return { subject: `[Mundalera] Sugestão de evento: ${singleLine(event.title)}`, text: lines.join('\n') };
}
