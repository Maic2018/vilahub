import type { Category, Occasion, Place, PlaceFilter } from '$lib/types/portal/places';
import { isEventTheme } from './eventThemes.ts';
import { normalizeText } from './places.ts';

// shortcut: ocasião deduzida do tipo do ponto (descrição vinda do OSM: "Bar", "Restaurante"...). Refinar depois
// com tags do OSM (cozinha, horário, mesas ao ar livre) e com votos da comunidade.
export const OCCASIONS: Record<Occasion, { label: string; emoji: string; words: string[] }> = {
	date: {
		label: 'Para um date',
		emoji: '💕',
		words: ['date', 'encontro', 'romantico', 'romantica', 'namorar', 'namoro', 'casal', 'jantar']
	},
	night: {
		label: 'Noite agitada',
		emoji: '🌙',
		words: ['balada', 'role', 'agito', 'agitado', 'agitada', 'noite', 'noturno', 'beber', 'cerveja', 'happy hour', 'festa']
	},
	kids: {
		label: 'Com crianças',
		emoji: '👨‍👩‍👧',
		words: ['crianca', 'criancas', 'filho', 'filhos', 'familia', 'infantil', 'parquinho', 'brincar']
	}
};

const RULES: Record<Occasion, (category: Category, type: string) => boolean> = {
	date: (category, type) => category === 'tourism' || type === 'Restaurante' || type === 'Café',
	night: (_category, type) => type === 'Bar',
	kids: (_category, type) => type === 'Praça / parque' || type === 'Centro esportivo'
};

export const isOccasion = (value: string): value is Occasion => Object.hasOwn(OCCASIONS, value);

export const placeOccasions = (place: Pick<Place, 'category' | 'description'>): Occasion[] =>
	(Object.keys(RULES) as Occasion[]).filter((occasion) => RULES[occasion](place.category, place.description ?? ''));

/** Um filtro (Todos, categoria ou ocasião) aceita este ponto? */
export function matchesPlaceFilter(item: { category: Category; occasions: Occasion[] }, filter: PlaceFilter) {
	if (filter === 'all') return true;
	// Corrida e Natal são filtros de evento: o mapa mostra os alfinetes dos eventos, não pontos.
	if (filter === 'none' || isEventTheme(filter)) return false;
	return isOccasion(filter) ? item.occasions.includes(filter) : item.category === filter;
}

/** "lugar pra date", "rolê sexta" → a ocasião, para sugerir o filtro em vez de buscar pelo nome. */
export function occasionFromSearch(search: string): Occasion | null {
	const text = ` ${normalizeText(search).replace(/[^a-z0-9]+/g, ' ').trim()} `;
	if (text.trim().length < 3) return null;
	const found = (Object.keys(OCCASIONS) as Occasion[]).find((occasion) =>
		OCCASIONS[occasion].words.some((word) => text.includes(` ${word} `))
	);
	return found ?? null;
}
