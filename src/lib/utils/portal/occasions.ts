import type { Category, Occasion, Place, PlaceFilter, PlaceTag } from '$lib/types/portal/places';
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

// Lugar para ver a virada (fogos, vista da cidade): pelo nome. Só turismo, lazer e bares/restaurantes, para o
// supermercado "Mirante" e a igreja do bairro Belvedere ficarem de fora.
const NEW_YEAR_SPOT = /\b(mirante|belvedere|praca do papa|rooftop|sky ?bar|skybar|terraco|lagoa da pampulha|orla)\b/;
const NEW_YEAR_CATEGORIES: Category[] = ['tourism', 'recreation', 'food'];
export const isNewYearSpot = (place: { name?: string; category: Category }) =>
	!!place.name && NEW_YEAR_CATEGORIES.includes(place.category) && NEW_YEAR_SPOT.test(normalizeText(place.name));

export const placeOccasions = (place: Pick<Place, 'category' | 'description'> & { name?: string }): PlaceTag[] => [
	...(Object.keys(RULES) as Occasion[]).filter((occasion) => RULES[occasion](place.category, place.description ?? '')),
	...(isNewYearSpot(place) ? (['newYear'] as const) : [])
];

/** Um filtro (Todos, categoria ou ocasião) aceita este ponto? */
export function matchesPlaceFilter(item: { category: Category; occasions: PlaceTag[] }, filter: PlaceFilter) {
	if (filter === 'all') return true;
	// 🥂 Réveillon: os alfinetes dos eventos e os lugares para ver a virada (mirantes, orla, rooftops).
	if (filter === 'newYear') return item.occasions.includes('newYear');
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
