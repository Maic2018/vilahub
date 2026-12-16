import type { Category, Occasion, Place } from '$lib/types/portal/places';
import { matchesPlaceFilter, OCCASIONS, placeOccasions } from './occasions.ts';
import { CATEGORIES } from './places.ts';
import { slugify } from './seo.ts';

/**
 * "Lugares por tipo": as ocasiões (date, noite, crianças) e as categorias, cada uma com página própria
 * (/lugares/por-tipo/para-date) para quem busca "lugar para date em BH" achar a lista no Google.
 */
export interface PlaceType {
	slug: string;
	filter: Category | Occasion;
	emoji: string;
	/** Nome curto, como no filtro do mapa: "Para um date". */
	label: string;
	/** Título da página: "Lugares para um date". */
	heading: string;
	occasion: boolean;
}

const OCCASION_PAGES: Record<Occasion, { slug: string; heading: string }> = {
	date: { slug: 'para-date', heading: 'Lugares para um date' },
	night: { slug: 'noite-agitada', heading: 'Lugares para uma noite agitada' },
	kids: { slug: 'com-criancas', heading: 'Lugares para ir com crianças' }
};

export const PLACE_TYPES: PlaceType[] = [
	...(Object.keys(OCCASIONS) as Occasion[]).map((occasion) => ({
		...OCCASION_PAGES[occasion],
		filter: occasion,
		emoji: OCCASIONS[occasion].emoji,
		label: OCCASIONS[occasion].label,
		occasion: true
	})),
	...(Object.keys(CATEGORIES) as Category[]).map((category) => ({
		slug: slugify(CATEGORIES[category].label),
		filter: category,
		emoji: CATEGORIES[category].emoji,
		label: CATEGORIES[category].label,
		heading: CATEGORIES[category].label,
		occasion: false
	}))
];

export const findPlaceType = (slug: string | null | undefined) => PLACE_TYPES.find((type) => type.slug === slug);

export const placeTypeFor = (filter: Category | Occasion) => PLACE_TYPES.find((type) => type.filter === filter)!;

export const isOfType = (place: Pick<Place, 'category' | 'description'>, type: PlaceType) =>
	matchesPlaceFilter({ category: place.category, occasions: placeOccasions(place) }, type.filter);

/** Cidade toda: /lugares/por-tipo/para-date; numa área: /lugares/savassi/para-date. */
export const placeTypePath = (slug: string, areaSlug?: string | null) =>
	areaSlug ? `/lugares/${areaSlug}/${slug}` : `/lugares/por-tipo/${slug}`;

/** Quantos lugares de cada tipo (por slug). */
export function countPlaceTypes(places: Pick<Place, 'category' | 'description'>[]) {
	const counts: Record<string, number> = Object.fromEntries(PLACE_TYPES.map((type) => [type.slug, 0]));
	for (const place of places) for (const type of PLACE_TYPES) if (isOfType(place, type)) counts[type.slug]++;
	return counts;
}
