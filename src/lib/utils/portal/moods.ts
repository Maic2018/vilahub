import type { Category, Occasion, PlaceFilter } from '$lib/types/portal/places';
import { isOccasion } from './occasions.ts';
import { CATEGORIES } from './places.ts';

/**
 * "Clima" da página do mapa para cada filtro: sutil, só para a pessoa sentir que mudou de assunto.
 * accent: botão marcado; card: fundo do cartão do topo; tiles: filtro CSS das imagens do mapa.
 */
export interface Mood {
	accent: string;
	/** Texto legível sobre o accent (branco ou tinta). */
	onAccent: string;
	card: string;
	tiles: string;
}

const INK = '#1e1240';
const WHITE = '#ffffff';

const OCCASION_MOODS: Record<Occasion, Omit<Mood, 'onAccent'>> = {
	// Rosado e quente, como luz de vela.
	date: {
		accent: '#db2777',
		card: 'linear-gradient(180deg, #fff0f6 0%, #ffffff 75%)',
		tiles: 'sepia(0.35) saturate(0.75) hue-rotate(-25deg) brightness(1.02)'
	},
	// Começo de noite: mapa mais escuro e azulado, cartão lavanda.
	night: {
		accent: '#4338ca',
		card: 'linear-gradient(180deg, #e9e7fb 0%, #f7f6fe 80%)',
		tiles: 'brightness(0.74) saturate(0.55) hue-rotate(200deg) contrast(1.06)'
	},
	// Brincadeira: amarelo de giz de cera com bolinhas, mapa mais claro e colorido.
	kids: {
		accent: '#ea580c',
		card: 'radial-gradient(circle, #fcd34d 1.3px, transparent 1.6px) 0 0 / 16px 16px, #fffbeb',
		tiles: 'saturate(0.95) brightness(1.06)'
	}
};

function hexToRgb(hex: string) {
	const value = Number.parseInt(hex.slice(1), 16);
	return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

function hueOf(hex: string) {
	const [r, g, b] = hexToRgb(hex).map((channel) => channel / 255);
	const max = Math.max(r, g, b);
	const delta = max - Math.min(r, g, b);
	if (!delta) return 0;
	const hue = max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
	return Math.round(((hue * 60) % 360 + 360) % 360);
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

// O sépia deixa a imagem em ~38° (marrom); girando a partir dele chega na cor da categoria.
const SEPIA_HUE = 38;

function categoryMood(category: Category): Omit<Mood, 'onAccent'> {
	const { color } = CATEGORIES[category];
	return {
		accent: color,
		card: `linear-gradient(180deg, color-mix(in srgb, ${color} 10%, white) 0%, #ffffff 75%)`,
		tiles: `sepia(0.22) hue-rotate(${hueOf(color) - SEPIA_HUE}deg) saturate(0.6) brightness(1.02)`
	};
}

/** null = Todos ou nenhum filtro: tema normal. */
export function moodFor(filter: PlaceFilter): Mood | null {
	if (filter === 'all' || filter === 'none') return null;
	const mood = isOccasion(filter) ? OCCASION_MOODS[filter] : categoryMood(filter);
	return { ...mood, onAccent: textOn(mood.accent) };
}
