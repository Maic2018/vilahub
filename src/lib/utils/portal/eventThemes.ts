import type { EventTheme } from '$lib/types/portal/places';
import { normalizeText } from './places.ts';

/**
 * Temas de evento que viram filtro no mapa (🏃 Corrida, 🎄 Natal), deduzidos do título e da descrição.
 * shortcut: por palavras; se errar muito, vira um campo do evento preenchido na pesquisa.
 */
export const EVENT_THEMES: Record<EventTheme, { label: string; emoji: string; color: string; title: RegExp; description: RegExp }> = {
	run: {
		label: 'Corrida',
		emoji: '🏃',
		color: '#e11d48',
		// "Popeye Run", "Noel Run", "Corre e Treino das Minas", "Meia Maratona"; caminhada sozinha não conta.
		title: /\b(corrida|corridas|maratona|park ?run|run|running|corre|rustica|trail|treinao)\b/,
		description: /\bcorrida de rua\b|\bprova de (corrida|5 ?km|10 ?km)\b/
	},
	christmas: {
		label: 'Natal',
		emoji: '🎄',
		color: '#15803d',
		// Na descrição só frases fortes: "em cartaz até o Natal" não faz o evento ser de Natal.
		title: /\b(natal|natalin[ao]s?|papai noel|noel|presepio|cantata|christmas|xmas)\b/,
		description: /\b(especial de natal|programacao natalina|papai noel|presepio|cantata de natal|auto de natal|concerto de natal)\b/
	}
};

export const isEventTheme = (value: string): value is EventTheme => Object.hasOwn(EVENT_THEMES, value);

export function eventThemes(event: { title: string; description: string | null }): EventTheme[] {
	const title = normalizeText(event.title);
	const description = normalizeText(event.description ?? '');
	return (Object.keys(EVENT_THEMES) as EventTheme[]).filter(
		(theme) => EVENT_THEMES[theme].title.test(title) || EVENT_THEMES[theme].description.test(description)
	);
}
