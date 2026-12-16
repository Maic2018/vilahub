import type { AreaKind } from '$lib/types/portal/areas';

/** Slug especial: cidade inteira, sem filtro de área. */
export const WHOLE_CITY_SLUG = 'bh';
/** Área aberta quando ninguém escolheu outra: a cidade toda (o site não é de um bairro só). */
export const DEFAULT_AREA = WHOLE_CITY_SLUG;
export const WHOLE_CITY_NAME = 'Toda BH';

export const AREA_KINDS: Record<AreaKind, { label: string; plural: string; color: string }> = {
	aglomerado: { label: 'Aglomerado', plural: 'Aglomerados', color: '#ea580c' },
	comunidade: { label: 'Comunidade', plural: 'Comunidades', color: '#f97316' },
	bairro: { label: 'Bairro', plural: 'Bairros', color: '#4f46e5' }
};

export const isAreaKind = (kind: string): kind is AreaKind => Object.hasOwn(AREA_KINDS, kind);

/** "no Betânia", "na Vila Estrela", "no Aglomerado da Serra" — para textos e SEO. */
export function inArea(name: string): string {
	const feminine = /^(vila|comunidade|favela|ocupação|pedreira|cabana|serra|pampulha|floresta|lagoinha|gameleira|savassi|barroca|graça|glória|concórdia|esplanada|liberdade|renascença|cidade)\b/i.test(name);
	return `${feminine ? 'na' : 'no'} ${name}`;
}
