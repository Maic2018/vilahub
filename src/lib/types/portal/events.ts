import type { EventTheme } from './places';

export type EventPeriod = 'week' | 'month' | 'nextMonth' | 'year';

/** Evento com tema (corrida, Natal) e alfinete, para o mapa: só o que o balão mostra. */
export interface MapEvent {
	id: string;
	title: string;
	startsAt: string;
	location: string | null;
	latitude: number;
	longitude: number;
	/** Alfinete no meio da rua ou no centro do bairro (endereço não achado): o balão avisa. */
	approximate: boolean;
	areaName: string | null;
	themes: EventTheme[];
}

export interface CommunityEvent {
	id: string;
	title: string;
	description: string | null;
	startsAt: string;
	location: string | null;
	sourceUrl: string | null;
	place: { id: string; name: string } | null;
	/** Região do evento (a dele ou, sem ela, a do local). */
	area: { slug: string; name: string } | null;
}

export interface NewEvent {
	title: string;
	description: string | null;
	startsAt: Date;
	neighborhood: string;
	street: string | null;
	location: string | null;
	placeId: string | null;
}
