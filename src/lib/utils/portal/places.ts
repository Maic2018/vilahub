import type { Category, MapPoint, Place, PlaceSuggestion } from '$lib/types/portal/places';
import type { Street } from '$lib/types/portal/streets';
import { CITY, optionalText, streetOf, validateAddress } from './address.ts';

export const CATEGORIES: Record<Category, { label: string; emoji: string; color: string }> = {
	tourism: { label: 'Turismo', emoji: '⭐', color: '#d97706' },
	store: { label: 'Comércio', emoji: '🛍️', color: '#4f46e5' },
	food: { label: 'Bares e restaurantes', emoji: '🍽️', color: '#db2777' },
	service: { label: 'Serviços', emoji: '🔧', color: '#0891b2' },
	health: { label: 'Saúde', emoji: '🏥', color: '#dc2626' },
	education: { label: 'Educação', emoji: '🎓', color: '#ca8a04' },
	religion: { label: 'Igrejas e templos', emoji: '🛐', color: '#7c3aed' },
	public: { label: 'Serviços públicos', emoji: '🏛️', color: '#475569' },
	recreation: { label: 'Praças e lazer', emoji: '🌳', color: '#16a34a' },
	meeting_point: { label: 'Pontos de encontro', emoji: '📍', color: '#ea580c' }
};

export const whatsappLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, '')}`;

export const directionsLink = (place: Place) =>
	`https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`;

export const normalizeText = (text: string) =>
	// ’ (apóstrofo do celular/IA) conta igual a ': "Olhos d’Água" = "Olhos d'Água".
	text.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/[’‘`´]/g, "'").toLowerCase();

export const matchesSearch = (place: Place, search: string) => {
	const query = normalizeText(search.trim());
	if (!query) return true;
	return [place.name, place.description ?? '', place.address ?? ''].some((text) => normalizeText(text).includes(query));
};

// Busca parcial e sem acento: "cecilia" encontra "Rua Santa Cecília".
export const isOnStreet = (place: Place, street: string) => {
	const query = normalizeText(street.trim());
	if (!query) return true;
	return !!place.address && normalizeText(streetOf(place.address)).includes(query);
};

export const isKnownCategory = (category: unknown): category is Category =>
	typeof category === 'string' && Object.hasOwn(CATEGORIES, category);

export const PLACE_LIMITS = { name: 120, detail: 120, phone: 30, description: 500 } as const;

const tooLong = (value: string | null, max: number) => !!value && value.length > max;

export function validatePlaceSuggestion(input: unknown): { data: PlaceSuggestion } | { error: string } {
	if (typeof input !== 'object' || input === null) return { error: 'Dados inválidos.' };
	const fields = input as Record<string, unknown>;

	const name = optionalText(fields.name);
	if (!name || name.length < 2) return { error: 'Informe o nome do ponto.' };
	if (tooLong(name, PLACE_LIMITS.name)) return { error: `O nome pode ter até ${PLACE_LIMITS.name} caracteres.` };

	const { category } = fields;
	if (!isKnownCategory(category)) return { error: 'Selecione a categoria.' };

	const address = validateAddress(fields);
	if ('error' in address) return { error: address.error };
	const { neighborhood, street } = address;

	const detail = optionalText(fields.detail);
	const phone = optionalText(fields.phone);
	const description = optionalText(fields.description);
	if (tooLong(detail, PLACE_LIMITS.detail)) return { error: `O número/complemento pode ter até ${PLACE_LIMITS.detail} caracteres.` };
	if (tooLong(phone, PLACE_LIMITS.phone)) return { error: 'Telefone inválido.' };
	if (tooLong(description, PLACE_LIMITS.description))
		return { error: `A descrição pode ter até ${PLACE_LIMITS.description} caracteres.` };

	const location = validLocation(fields.location);
	if (location === undefined) return { error: 'Local do mapa inválido.' };
	// O número é opcional (quem trabalha em casa não precisa expor a casa), mas sem rua nem local marcado
	// não dá para pôr o pino no mapa.
	if (!street && !location) return { error: 'Informe a rua. O número pode ficar em branco.' };

	return {
		data: { name, category, neighborhood, street, detail, phone, description, location }
	};
}

/** null = não marcou no mapa; undefined = veio algo que não é coordenada. */
function validLocation(value: unknown): MapPoint | null | undefined {
	if (value === undefined || value === null) return null;
	if (typeof value !== 'object') return undefined;
	const { latitude, longitude } = value as Record<string, unknown>;
	const inRange = (number: unknown, limit: number): number is number =>
		typeof number === 'number' && Number.isFinite(number) && Math.abs(number) <= limit;
	return inRange(latitude, 90) && inRange(longitude, 180) ? { latitude, longitude } : undefined;
}

// Uma rua estreita e reta tem caixa quase sem altura (ou largura); a folga cobre o ponto na calçada.
const STREET_MARGIN_DEGREES = 0.0003; // ~30 m

/**
 * Rua do ponto marcado no mapa.
 * shortcut: usa a caixa (bounds) da rua e escolhe a menor que contém o ponto; esquinas podem
 * cair na rua vizinha. A pessoa confere e corrige no formulário. Trocar pela distância até a
 * geometria da rua se errar muito.
 */
export function streetAt(streets: Street[], { latitude, longitude }: MapPoint) {
	let best: Street | null = null;
	let bestArea = Infinity;
	for (const street of streets) {
		const inside =
			latitude >= street.south - STREET_MARGIN_DEGREES &&
			latitude <= street.north + STREET_MARGIN_DEGREES &&
			longitude >= street.west - STREET_MARGIN_DEGREES &&
			longitude <= street.east + STREET_MARGIN_DEGREES;
		const area = (street.north - street.south + STREET_MARGIN_DEGREES) * (street.east - street.west + STREET_MARGIN_DEGREES);
		if (inside && area < bestArea) [best, bestArea] = [street, area];
	}
	return best;
}

/** streetCenter: meio da rua informada, para o pino quando não há número nem local marcado. */
export function formatPlaceSuggestionEmail(place: PlaceSuggestion, streetCenter: MapPoint | null = null) {
	const address = [place.street, place.detail].filter(Boolean).join(', ');
	const mapsSearch = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([address, place.neighborhood, CITY.replace(' · ', ' - ')].filter(Boolean).join(', '))}`;
	const lines = [
		'Nova sugestão de ponto enviada pelo mapa da Mundalera.',
		'',
		`Nome: ${place.name}`,
		`Categoria: ${CATEGORIES[place.category].label}`,
		`Bairro: ${place.neighborhood}`,
		`Endereço: ${address || '-'}${place.street && !place.detail ? ' (sem número: não quer expor o local)' : ''}`,
		`Telefone/WhatsApp: ${place.phone ?? '-'}`,
		`Descrição: ${place.description ?? '-'}`,
		'',
		'Para publicar, cadastre em Place pelo Prisma Studio (npm run studio):',
		`category = ${place.category}`,
		`address = ${address || '(deixe vazio)'}`,
		...(place.location
			? [
					`latitude = ${place.location.latitude}`,
					`longitude = ${place.location.longitude}`,
					'(marcado no mapa por quem sugeriu; confira no link)',
					`https://www.google.com/maps/search/?api=1&query=${place.location.latitude},${place.location.longitude}`
				]
			: streetCenter && !place.detail
				? [
						`latitude = ${streetCenter.latitude.toFixed(6)}`,
						`longitude = ${streetCenter.longitude.toFixed(6)}`,
						'(meio da rua, sem número: o pino não marca a casa de ninguém)'
					]
				: ['latitude/longitude: abra o link abaixo, clique com o botão direito no local e copie as coordenadas.', mapsSearch])
	];
	return { subject: `[Mundalera] Sugestão de ponto: ${place.name.replace(/\s+/g, ' ')}`, text: lines.join('\n') };
}

/** Ponto como está no banco, sem o que a API calcula a partir das áreas. */
type PlaceRecord = Omit<Place, 'neighborhood' | 'community' | 'areaSlug'>;

/** Valores do formulário a partir de um ponto existente, para sugerir alteração. */
export function placeFormValues(place: PlaceRecord) {
	const [street = '', ...rest] = (place.address ?? '').split(',');
	return {
		name: place.name,
		category: place.category,
		street: street.trim(),
		detail: rest.join(',').trim(),
		phone: place.whatsapp ?? place.phone ?? '',
		description: place.description ?? ''
	};
}

const CHANGE_LABELS = {
	name: 'Nome',
	category: 'Categoria',
	street: 'Rua',
	detail: 'Número/complemento',
	phone: 'Telefone/WhatsApp',
	description: 'Descrição'
} as const;

/** Email com só o que mudou; null quando nada mudou e o ponto não foi marcado como fechado. */
export function formatPlaceChangeEmail(current: PlaceRecord, suggestion: PlaceSuggestion, closed: boolean) {
	const before = placeFormValues(current);
	const after = { ...suggestion, street: suggestion.street ?? '', detail: suggestion.detail ?? '', phone: suggestion.phone ?? '', description: suggestion.description ?? '' };
	const show = (key: keyof typeof CHANGE_LABELS, value: string) =>
		key === 'category' && isKnownCategory(value) ? CATEGORIES[value].label : value || '-';

	const changes = (Object.keys(CHANGE_LABELS) as (keyof typeof CHANGE_LABELS)[])
		.filter((key) => before[key] !== after[key])
		.map((key) => `- ${CHANGE_LABELS[key]}: ${show(key, before[key])} → ${show(key, after[key])}`);
	if (!closed && changes.length === 0) return null;

	const lines = [
		'Sugestão de alteração de ponto enviada pelo mapa da Mundalera.',
		'',
		`Ponto: ${current.name} (${current.address ?? 'sem endereço'})`,
		`id = ${current.id}`,
		'',
		...(closed ? ['AVISO: disseram que este ponto fechou ou não existe mais.', ''] : []),
		...(changes.length ? ['Alterações sugeridas:', ...changes, ''] : []),
		'Para aplicar, edite (ou apague) o Place com esse id no Prisma Studio (npm run studio).',
		'Atenção: um novo npm run import:osm sobrescreve edições em pontos que vieram do OpenStreetMap.'
	];
	return { subject: `[Mundalera] Alteração de ponto: ${current.name.replace(/\s+/g, ' ')}`, text: lines.join('\n') };
}

// Mesmo ponto no mapa: a menos disso, os ícones ficam um em cima do outro (mesma casa, mesma loja).
const SAME_SPOT_METERS = 4;
// Mesmo endereço com número = mesmo prédio, desde que perto (o OSM às vezes erra o número de um deles).
const SAME_BUILDING_METERS = 40;
const METERS_PER_DEGREE = 111_000;

const metersBetween = (a: MapPoint, b: MapPoint) => {
	const longitudeScale = Math.cos((a.latitude * Math.PI) / 180);
	return Math.hypot(a.latitude - b.latitude, (a.longitude - b.longitude) * longitudeScale) * METERS_PER_DEGREE;
};

// Só endereço com número conta: "Rua Ophil Ribeiro" sozinho junta lugares da rua inteira.
const buildingKey = (address: string | null) =>
	address && /,\s*\d/.test(address) ? normalizeText(address).replace(/\s+/g, ' ').trim() : null;

/**
 * Lugares que caem no mesmo ponto do mapa (prédio, galeria, casa com mais de um negócio).
 * Grupos de 2 ou mais viram um ícone só, que abre ("explode") ao clicar. Ordem dos grupos segue a dos lugares.
 */
export function groupSameSpot<T extends Pick<Place, 'address' | 'latitude' | 'longitude'>>(places: T[]): T[][] {
	const parent = places.map((_, index) => index);
	const root = (index: number): number => (parent[index] === index ? index : (parent[index] = root(parent[index])));
	const join = (a: number, b: number) => (parent[root(b)] = root(a));

	const byBuilding = new Map<string, number>();
	places.forEach((place, index) => {
		const key = buildingKey(place.address);
		const first = key ? byBuilding.get(key) : undefined;
		if (key && first === undefined) byBuilding.set(key, index);
		else if (first !== undefined && metersBetween(places[first], place) <= SAME_BUILDING_METERS) join(first, index);
	});
	// Grade de ~4 m: só compara com os vizinhos de célula, em vez de todos com todos (milhares de pontos).
	const cellSize = SAME_SPOT_METERS / METERS_PER_DEGREE;
	const cells = new Map<string, number[]>();
	const cellOf = (place: T) => [Math.floor(place.latitude / cellSize), Math.floor(place.longitude / cellSize)];
	places.forEach((place, index) => {
		const [row, column] = cellOf(place);
		for (let dRow = -1; dRow <= 1; dRow++)
			for (let dColumn = -1; dColumn <= 1; dColumn++)
				for (const other of cells.get(`${row + dRow}:${column + dColumn}`) ?? [])
					if (metersBetween(places[other], place) <= SAME_SPOT_METERS) join(other, index);
		const key = `${row}:${column}`;
		cells.set(key, [...(cells.get(key) ?? []), index]);
	});

	const groups = new Map<number, T[]>();
	places.forEach((place, index) => {
		const key = root(index);
		groups.set(key, [...(groups.get(key) ?? []), place]);
	});
	return [...groups.values()];
}
