export type EventPeriod = 'week' | 'month' | 'year';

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
