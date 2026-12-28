import type { CommunityEvent } from '$lib/types/portal/events';
import type { EventTheme, PlaceFilter } from '$lib/types/portal/places';
import { EVENT_THEMES, isEventTheme, isThemeInSeason } from './eventThemes.ts';
import { OCCASIONS } from './occasions.ts';
import { hasKnownTime } from './events.ts';
import { normalizeText } from './places.ts';

/**
 * Filtros do mural: tipo do evento e turno.
 * shortcut: o tipo é deduzido por palavras do título, da descrição e do nome do local (sem campo no banco).
 * Um evento pode ter vários tipos ("Bloco infantil" = Carnaval e Com crianças); sem palavra-chave, fica sem tipo.
 * Os que também são filtro no mapa (Réveillon, Natal, Corrida, Com crianças) usam o mesmo nome, emoji, regra e cor
 * (mapFilter: a cor do botão marcado vem do clima do filtro do mapa).
 */
export type EventKind =
	| 'music'
	| 'carnival'
	| 'stage'
	| 'cinema'
	| 'kids'
	| 'food'
	| 'sport'
	| 'learn'
	| 'faith'
	| 'tour'
	| 'run'
	| 'christmas'
	| 'newYear';

export const EVENT_KINDS: Record<EventKind, { slug: string; label: string; emoji: string; words: RegExp; mapFilter?: PlaceFilter }> = {
	music: {
		slug: 'musica',
		label: 'Música e shows',
		emoji: '🎶',
		words: /\b(show|shows|samba|pagode|funk|rock|jazz|blues|soul|forro|sertanej\w*|mpb|rap|hip ?hop|reggae|choro|seresta|dj|baile|party|musica\w*|banda|tributo|orquestra|concerto|coral|cantata|candlelight|recital|sarau|roda de samba|festival|sessions|acustico|ao vivo|pop|eletro\w*|techno|house|rave|pista|pistas|festa junina|sao joao|arraia\w*|flauta|violao)\b/
	},
	carnival: {
		slug: 'carnaval',
		label: 'Carnaval',
		emoji: '🎭',
		words: /\b(carnaval|carna\w*|bloco|blocos|folia|ensaio aberto)\b/
	},
	stage: {
		slug: 'teatro',
		label: 'Teatro, humor e dança',
		emoji: '🎟️',
		words: /\b(teatro|peca|espetaculo|comedia|stand ?up|humor|musical|circo|circense|palhac\w*|danca|ballet|bale|cia|companhia|monologo|improviso|magica|magic)\b/
	},
	cinema: {
		slug: 'cinema',
		label: 'Cinema',
		emoji: '🎬',
		words: /\b(cine|cinema|filme|filmes|sessao de cinema|mostra de cinema|documentario)\b/
	},
	kids: {
		slug: 'criancas',
		label: OCCASIONS.kids.label,
		emoji: OCCASIONS.kids.emoji,
		mapFilter: 'kids',
		words: /\b(infantil|infantis|crianca|criancas|kids|colonia de ferias|ferias|familia|meninada|mirim|baby|bebe|bebes|contacao|piquenique|brinquedos|brincadeiras|brincar)\b/
	},
	food: {
		slug: 'feiras',
		label: 'Feiras e comida',
		emoji: '🛍️',
		words: /\b(feira|feirinha|bazar|brecho|mercado|gastronom\w*|food|comida|cerveja\w*|vinho|vino|degustacao|chopp|churrasco|feijoada|confeit\w*|artesanato|artesana\w*)\b/
	},
	sport: {
		slug: 'esporte',
		label: 'Esporte e movimento',
		emoji: '⚽',
		words: /\b(corrida|maratona|run|running|treinao|caminhada|pedal|ciclismo|bike|futebol|volei|basquete|superliga|jogo|campeonato|torneio|yoga|ioga|ginastica|capoeira|lian gong|alongamento|pilates|zumba|aulao|skate|natacao|luta|jiu|karate|judo|taekwondo|tai chi|arquearia|tiro com arco|trilha)\b/
	},
	learn: {
		slug: 'cursos',
		label: 'Cursos e palestras',
		emoji: '📚',
		words: /\b(oficina|oficinas|curso|cursos|workshop|aula|aulas|palestra|palestras|meeting|summit|lideranca|iniciantes|atelie|forum|seminario|congresso|simposio|conferencia|treinamento|mentoria|capacitacao|roda de conversa|bate[ -]papo|debate|lancamento de livro|leitura)\b/
	},
	faith: {
		slug: 'fe',
		label: 'Fé e espiritualidade',
		emoji: '🙏',
		words: /\b(missa|missas|culto|vigilia|paroquia|igreja|santuario|catedral|novena|terco|adoracao|louvor|gospel|espiritual|espiritualidade|meditacao|retiro)\b/
	},
	tour: {
		slug: 'passeios',
		label: 'Passeios e exposições',
		emoji: '🖼️',
		words: /\b(exposicao|exposicoes|museu|passeio|visita|visitas|tour|roteiro|imersiv\w*|zoo|zoologico|aquario|iluminacao|mirante|galeria|acervo)\b/
	},
	// Temas do mapa: a regra é a do mapa (frases fortes na descrição; ver eventThemes()).
	run: themeKind('run'),
	christmas: themeKind('christmas'),
	newYear: themeKind('newYear')
};

function themeKind(theme: EventTheme) {
	const { slug, label, emoji, title } = EVENT_THEMES[theme];
	return { slug, label, emoji, words: title, mapFilter: theme };
}

/** Como no mapa: Réveillon vem primeiro; o resto, do que tem mais evento para o que tem menos. */
export const FEATURED_KINDS: EventKind[] = ['newYear'];

/** Como no mapa: Natal some depois do dia 25/12 (os eventos continuam na lista, só o filtro sai). */
export const isKindInSeason = (kind: EventKind, date = new Date()) => !isEventTheme(kind) || isThemeInSeason(kind, date);

export const EVENT_KIND_KEYS = Object.keys(EVENT_KINDS) as EventKind[];

type KindSource = Pick<CommunityEvent, 'title' | 'description'> & { place?: { name: string } | null };

/** Tipos do evento: pelo título, pela descrição e pelo nome do local ("Teatro Sesiminas" = Teatro). */
export function eventKinds(event: KindSource): EventKind[] {
	const text = normalizeText([event.title, event.description, event.place?.name].filter(Boolean).join(' · '));
	const title = normalizeText(event.title);
	return EVENT_KIND_KEYS.filter((kind) => {
		// Temas do mapa: na descrição só as frases fortes ("em cartaz até o Natal" não faz o evento ser de Natal).
		if (isEventTheme(kind)) {
			const theme = EVENT_THEMES[kind];
			return theme.title.test(title) || theme.description.test(normalizeText(event.description ?? ''));
		}
		return EVENT_KINDS[kind].words.test(text);
	});
}

export const findEventKind = (slug: string | null | undefined): EventKind | null =>
	EVENT_KIND_KEYS.find((kind) => EVENT_KINDS[kind].slug === slug) ?? null;

export type EventShift = 'any' | 'morning' | 'afternoon' | 'night';

export const EVENT_SHIFTS: { key: EventShift; label: string; emoji: string }[] = [
	{ key: 'any', label: 'Qualquer hora', emoji: '' },
	{ key: 'morning', label: 'Manhã', emoji: '🌅' },
	{ key: 'afternoon', label: 'Tarde', emoji: '☀️' },
	{ key: 'night', label: 'Noite', emoji: '🌙' }
];

const BH_PARTS = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', hour: 'numeric', hourCycle: 'h23' });

/** Hora (0–23) no fuso de BH. */
const bhHour = (startsAt: string) => Number(BH_PARTS.formatToParts(new Date(startsAt)).find((part) => part.type === 'hour')!.value);

/** Manhã até 12h, tarde até 18h, noite (e madrugada) depois. Evento sem horário não entra num turno. */
export function matchesShift(startsAt: string, shift: EventShift) {
	if (shift === 'any') return true;
	if (!hasKnownTime(startsAt)) return false;
	const hour = bhHour(startsAt);
	if (shift === 'morning') return hour >= 5 && hour < 12;
	if (shift === 'afternoon') return hour >= 12 && hour < 18;
	return hour >= 18 || hour < 5;
}
