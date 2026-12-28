export type Category =
	| 'tourism'
	| 'store'
	| 'food'
	| 'service'
	| 'health'
	| 'education'
	| 'religion'
	| 'public'
	| 'recreation'
	| 'meeting_point';

/** Para que serve o lugar (date, noite...), deduzido do tipo do ponto: ver utils/portal/occasions. */
export type Occasion = 'date' | 'night' | 'kids';

/** Ocasião ou lugar bom para a virada do ano (mirante, orla, rooftop), que aparece no filtro 🥂 Réveillon. */
export type PlaceTag = Occasion | 'newYear';

/** Tema de evento com filtro e alfinete próprios no mapa: ver utils/portal/eventThemes. */
export type EventTheme = 'run' | 'christmas' | 'newYear';

/** 'none' = tudo desmarcado: o mapa fica só com os contornos. Tema de evento: só os eventos dele, sem pontos. */
export type PlaceFilter = Category | Occasion | EventTheme | 'all' | 'none';

export interface Place {
	id: string;
	name: string;
	category: Category;
	description: string | null;
	address: string | null;
	phone: string | null;
	whatsapp: string | null;
	latitude: number;
	longitude: number;
	/** Bairro oficial onde o ponto está (ligação feita pelo import:osm); null = ainda não ligado. */
	neighborhood: string | null;
	/** Comunidade (vila/favela) ou aglomerado onde o ponto está, se estiver em uma. */
	community: string | null;
	/** Slug da área mais específica (comunidade, senão bairro), para o link "Lugares de ...". */
	areaSlug: string | null;
}

/** Ponto resumido para o mapa da cidade toda (bolinha colorida); ocasiões só quando houver (JSON menor). */
export type PlaceDot = [latitude: number, longitude: number, category: Category, occasions?: PlaceTag[]];

export interface MapPoint {
	latitude: number;
	longitude: number;
}

export interface PlaceSuggestion {
	name: string;
	category: Category;
	neighborhood: string;
	/** null = sem endereço (ex.: negócio em casa); fica só o bairro. */
	street: string | null;
	detail: string | null;
	phone: string | null;
	description: string | null;
	/** Local marcado no mapa com o botão direito (ou segurando o dedo). */
	location: MapPoint | null;
}
