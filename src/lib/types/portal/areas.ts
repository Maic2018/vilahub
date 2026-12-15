export type AreaKind = 'bairro' | 'comunidade' | 'aglomerado';

export interface AreaSummary {
	slug: string;
	name: string;
	kind: AreaKind;
	regional: string | null;
}

export interface AreaListItem extends AreaSummary {
	placeCount: number;
}

export interface AreaOutline extends AreaSummary {
	/** Anéis do contorno, cada um [[latitude, longitude], ...]. Mais de um = área em pedaços. */
	rings: [number, number][][];
}

export interface AreaDetail extends AreaOutline {
	south: number;
	west: number;
	north: number;
	east: number;
}
