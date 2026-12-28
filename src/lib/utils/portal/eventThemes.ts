import type { EventTheme } from '$lib/types/portal/places';
import { normalizeText } from './places.ts';

/**
 * Temas de evento que viram filtro no mapa (🏃 Corrida, 🎄 Natal, 🥂 Réveillon), deduzidos do título e da descrição.
 * shortcut: por palavras; se errar muito, vira um campo do evento preenchido na pesquisa.
 */
export const EVENT_THEMES: Record<
	EventTheme,
	/** slug: no link do mapa com o filtro marcado (/?filtro=corrida). */
	{ slug: string; label: string; emoji: string; color: string; title: RegExp; description: RegExp }
> = {
	run: {
		slug: 'corrida',
		label: 'Corrida',
		emoji: '🏃',
		color: '#e11d48',
		// "Popeye Run", "Noel Run", "Corre e Treino das Minas", "Meia Maratona"; caminhada sozinha não conta.
		title: /\b(corrida|corridas|maratona|park ?run|run|running|corre|rustica|trail|treinao)\b/,
		description: /\bcorrida de rua\b|\bprova de (corrida|5 ?km|10 ?km)\b/
	},
	christmas: {
		slug: 'natal',
		label: 'Natal',
		emoji: '🎄',
		color: '#15803d',
		// Na descrição só frases fortes: "em cartaz até o Natal" não faz o evento ser de Natal.
		title: /\b(natal|natalin[ao]s?|papai noel|noel|presepio|cantata|christmas|xmas)\b/,
		description: /\b(especial de natal|programacao natalina|papai noel|presepio|cantata de natal|auto de natal|concerto de natal)\b/
	},
	newYear: {
		slug: 'reveillon',
		label: 'Réveillon',
		emoji: '🥂',
		color: '#b45309',
		// "Virada" sozinha não conta: a Virada Cultural é em outra época.
		title: /\b(reveillon|reveion|ano[ -]novo|virada (do|de) ano|new year)\b/,
		description: /\b(reveillon|virada do ano|virada de ano|festa de ano[ -]novo|passagem de ano)\b/
	}
};

/** Filtro do tema no mapa fora de época some: Natal só de novembro até o dia 25/12 (depois disso as sobras atrapalham). */
export function isThemeInSeason(theme: EventTheme, date = new Date()): boolean {
	if (theme !== 'christmas') return true;
	const month = date.getMonth();
	return month === 10 || (month === 11 && date.getDate() <= 25);
}

export const isEventTheme = (value: string): value is EventTheme => Object.hasOwn(EVENT_THEMES, value);

/** "corrida" → 'run' (link /?filtro=corrida); outro texto = null. */
export const findEventTheme = (slug: string | null | undefined): EventTheme | null =>
	(Object.keys(EVENT_THEMES) as EventTheme[]).find((theme) => EVENT_THEMES[theme].slug === slug) ?? null;

/** Mapa da cidade toda com o filtro do tema marcado. */
export const eventThemeMapPath = (theme: EventTheme) => `/?filtro=${EVENT_THEMES[theme].slug}`;

export function eventThemes(event: { title: string; description: string | null }): EventTheme[] {
	const title = normalizeText(event.title);
	const description = normalizeText(event.description ?? '');
	return (Object.keys(EVENT_THEMES) as EventTheme[]).filter(
		(theme) => EVENT_THEMES[theme].title.test(title) || EVENT_THEMES[theme].description.test(description)
	);
}
