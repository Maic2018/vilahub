import type { Category, EventTheme, Occasion, PlaceFilter } from '$lib/types/portal/places';
import { isEventTheme } from './eventThemes.ts';
import { isOccasion } from './occasions.ts';
import { CATEGORIES } from './places.ts';

/**
 * "Clima" da caixa do topo do mapa para cada filtro: sutil, só para a pessoa sentir que mudou de assunto.
 * O mapa em si não muda. accent: botão marcado; card: fundo da caixa; emojis: espalhados de leve no fundo.
 */
export interface Mood {
	accent: string;
	/** Texto legível sobre o accent (branco ou tinta). */
	onAccent: string;
	card: string;
	emojis: string[];
}

const INK = '#1e1240';
const WHITE = '#ffffff';

const OCCASION_MOODS: Record<Occasion, Omit<Mood, 'onAccent'>> = {
	// Rosado e quente, como luz de vela.
	date: {
		accent: '#db2777',
		card: 'linear-gradient(180deg, #fff0f6 0%, #ffffff 75%)',
		emojis: ['💕', '❤️', '✨', '🥂', '🌙', '💕']
	},
	// Começo de noite: caixa lavanda.
	night: {
		accent: '#4338ca',
		card: 'linear-gradient(180deg, #e9e7fb 0%, #f7f6fe 80%)',
		emojis: ['🌙', '✨', '🍻', '⭐', '🎶', '🎆']
	},
	// Brincadeira: amarelo de giz de cera com bolinhas.
	kids: {
		accent: '#ea580c',
		card: 'radial-gradient(circle, #fcd34d 1.3px, transparent 1.6px) 0 0 / 16px 16px, #fffbeb',
		emojis: ['🎈', '⚽', '⭐', '🎁', '🍕', '🎈']
	}
};

const EVENT_THEME_MOODS: Record<EventTheme, Omit<Mood, 'onAccent'>> = {
	// Faixa de largada: vermelho com a caixa levemente rosada.
	run: {
		accent: '#e11d48',
		card: 'linear-gradient(180deg, #fff1f2 0%, #ffffff 75%)',
		emojis: ['🏃', '🏅', '🏁', '⭐', '✨', '🗺️']
	},
	// Pinheiro e luzinhas.
	christmas: {
		accent: '#15803d',
		card: 'linear-gradient(180deg, #ecfdf3 0%, #fff7f7 80%)',
		emojis: ['🎄', '⭐', '🎁', '❄️', '🔔', '✨']
	},
	// Fogos e champanhe: dourado sobre creme.
	newYear: {
		accent: '#b45309',
		card: 'radial-gradient(circle, #fcd34d 1.2px, transparent 1.5px) 0 0 / 18px 18px, #fffbeb',
		emojis: ['🥂', '🎆', '🎇', '✨', '🍾', '🕛']
	}
};

function hexToRgb(hex: string) {
	const value = Number.parseInt(hex.slice(1), 16);
	return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

// Contraste WCAG contra branco: abaixo de 4,5 o texto vai em tinta (amarelos e laranjas claros).
function textOn(hex: string) {
	const [r, g, b] = hexToRgb(hex).map((channel) => {
		const value = channel / 255;
		return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
	});
	const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
	return 1.05 / (luminance + 0.05) >= 4.5 ? WHITE : INK;
}

const CATEGORY_EMOJIS: Record<Category, string[]> = {
	tourism: ['⭐', '📸', '🗺️', '📍', '✨'],
	store: ['🛍️', '🏷️', '🎁', '🛒', '✨'],
	food: ['🍽️', '🍕', '🍻', '☕', '⭐'],
	service: ['🔧', '✏️', '📋', '📞', '✅'],
	health: ['🏥', '❤️', '🌼', '📞', '✨'],
	education: ['📚', '✏️', '🎓', '⭐', '📋'],
	religion: ['🕊️', '✨', '🎶', '❤️', '⭐'],
	public: ['🏛️', '📋', '🏢', '📍', '🗺️'],
	recreation: ['🌳', '🌼', '⚽', '🎈', '✨'],
	meeting_point: ['📍', '💬', '❤️', '🗺️', '✨']
};

function categoryMood(category: Category): Omit<Mood, 'onAccent'> {
	const { color } = CATEGORIES[category];
	return {
		accent: color,
		card: `linear-gradient(180deg, color-mix(in srgb, ${color} 10%, white) 0%, #ffffff 75%)`,
		emojis: CATEGORY_EMOJIS[category]
	};
}

/** null = Todos ou nenhum filtro: tema normal. */
export function moodFor(filter: PlaceFilter): Mood | null {
	if (filter === 'all' || filter === 'none') return null;
	const mood = isEventTheme(filter) ? EVENT_THEME_MOODS[filter] : isOccasion(filter) ? OCCASION_MOODS[filter] : categoryMood(filter);
	return { ...mood, onAccent: textOn(mood.accent) };
}

export type FestiveSeason = 'christmas' | 'newYear';

/**
 * Enfeites da época: Natal de 1º a 25 de dezembro (touca, árvore, Papai Noel); Réveillon de 26 de dezembro a
 * 6 de janeiro, Dia de Reis (chapéu de festa, taças, 🥳). Fora disso, nenhum.
 */
export function festiveSeason(date: Date): FestiveSeason | null {
	const month = date.getMonth();
	const day = date.getDate();
	if (month === 11) return day <= 25 ? 'christmas' : 'newYear';
	return month === 0 && day <= 6 ? 'newYear' : null;
}
