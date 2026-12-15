import { normalizeText } from '../src/lib/utils/portal/places.ts';

export interface ResearchedEvent {
	title: string;
	startsAt: string;
	location: string | null;
	/** Nome do bairro, comunidade ou aglomerado, como está no mapa. */
	area: string | null;
	description: string | null;
	sourceUrl: string;
}

// Dia local do evento ("2026-12-20T22:00:00-03:00" → 2026-12-20), sem depender do fuso da máquina.
const localDay = (startsAt: string) => startsAt.slice(0, 10);

/** Domingo da semana (o mural vai de domingo a sábado). */
function weekOf(day: string) {
	const date = new Date(`${day}T00:00:00Z`);
	date.setUTCDate(date.getUTCDate() - date.getUTCDay());
	return date.toISOString().slice(0, 10);
}

const joinList = (items: string[]) => (items.length === 1 ? items[0] : `${items.slice(0, -1).join(', ')} e ${items.at(-1)}`);

const dayMonth = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;

/**
 * Atração aberta vários dias (Vila de Natal, presépio, peça em cartaz) vinha uma entrada por dia e enchia o
 * mural de cartões iguais. Fica uma por semana, no primeiro dia, com os outros dias da semana na descrição.
 * Atividade semanal (uma por semana) não muda.
 */
export function oncePerWeek(events: ResearchedEvent[]): ResearchedEvent[] {
	const groups = Map.groupBy(events, (event) => [normalizeText(event.title), event.area ?? '', event.location ?? ''].join('|'));
	return [...groups.values()].flatMap((group) => {
		const byWeek = Map.groupBy(
			[...group].sort((a, b) => a.startsAt.localeCompare(b.startsAt)),
			(event) => weekOf(localDay(event.startsAt))
		);
		return [...byWeek.values()].map(([first, ...others]) => {
			const firstDay = localDay(first.startsAt);
			const otherDays = [...new Set(others.map((event) => localDay(event.startsAt)))].filter((day) => day !== firstDay);
			// Outra sessão no mesmo dia (ex.: 16h e 20h): o cartão é o da primeira, o horário da outra vai no texto.
			const sameDayTimes = others.filter((event) => localDay(event.startsAt) === firstDay).map((event) => event.startsAt.slice(11, 16).replace(':', 'h'));
			const notes = [
				sameDayTimes.length ? `Outra sessão às ${joinList(sameDayTimes)}.` : null,
				otherDays.length ? `Também em ${joinList(otherDays.map(dayMonth))}.` : null
			].filter(Boolean);
			if (!notes.length) return first;
			return { ...first, description: [first.description, ...notes].filter(Boolean).join(' ') };
		});
	});
}
