/**
 * Regras do verificador de eventos pesquisados (scripts/check-events.ts), separadas para testar sem rede e sem banco.
 */
import { normalizeText } from '../src/lib/utils/portal/places.ts';
import type { ResearchedEvent } from './events-merge.ts';

/** Evento como vem da pesquisa: na seção "a confirmar" o startsAt é null. */
export type RawEvent = Omit<ResearchedEvent, 'startsAt'> & { startsAt: string | null };

export interface Block {
	/** Número da seção do .md ("## 2. Blocos de rua" → 2); 0 para arquivo .json. */
	section: number;
	heading: string;
	events: RawEvent[];
}

/** Os arrays JSON de um .md (cada bloco ```json), com a seção "## N. Título" em que estão. */
export function blocksFromMarkdown(markdown: string): Block[] {
	const blocks: Block[] = [];
	let section = 0;
	let heading = '';
	const lines = markdown.split(/\r?\n/);
	for (let i = 0; i < lines.length; i++) {
		const title = lines[i].match(/^##\s+(\d+)\.\s*(.*)$/);
		if (title) {
			section = Number(title[1]);
			heading = title[2].trim();
		}
		if (!/^```json\s*$/.test(lines[i])) continue;
		const end = lines.findIndex((line, j) => j > i && /^```\s*$/.test(line));
		if (end < 0) throw new Error(`Bloco \`\`\`json sem fechamento na linha ${i + 1}`);
		blocks.push({ section, heading, events: JSON.parse(lines.slice(i + 1, end).join('\n')) });
		i = end;
	}
	return blocks;
}

/** Problemas que impedem o import (o import-events.ts recusaria o evento). */
export function invalidReasons(event: RawEvent): string[] {
	const reasons: string[] = [];
	if (!event.title?.trim()) reasons.push('sem título');
	if (!event.startsAt) reasons.push('sem data (a confirmar)');
	// Com fuso: sem ele, a hora dependeria do fuso da máquina que importa.
	else if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/.test(event.startsAt) || Number.isNaN(Date.parse(event.startsAt)))
		reasons.push(`data inválida: ${event.startsAt}`);
	if (!event.sourceUrl?.startsWith('https://')) reasons.push('fonte sem https');
	return reasons;
}

const MONTHS = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MONTHS_SHORT = MONTHS.map((month) => month.slice(0, 3));

/**
 * O dia do evento aparece no texto da página? Aceita 03/01, 3/1, 03.01, 2027-01-03, "3 de janeiro" e "03 jan".
 * Página de agenda ou de temporada às vezes não traz cada dia: é aviso, não erro.
 */
export function pageMentionsDay(pageText: string, startsAt: string): boolean {
	const [year, month, day] = startsAt.slice(0, 10).split('-').map(Number);
	const text = normalizeText(pageText);
	const d = `0?${day}`;
	const m = `0?${month}`;
	const patterns = [
		`(^|\\D)${d}\\s*[/.-]\\s*${m}(\\D|$)`,
		`${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
		`(^|\\D)${d}(º|o)?\\s*(de\\s+)?${MONTHS[month - 1]}`,
		`(^|\\D)${d}\\s*(de\\s+)?${MONTHS_SHORT[month - 1]}(\\W|$)`
	];
	return patterns.some((pattern) => new RegExp(pattern).test(text));
}

const STOPWORDS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'no', 'na', 'com', 'o', 'a', 'os', 'as', 'para', 'bh', 'belo', 'horizonte', '2026', '2027']);

const words = (title: string) =>
	new Set(
		normalizeText(title)
			.split(/[^a-z0-9]+/)
			.filter((word) => word.length > 1 && !STOPWORDS.has(word))
	);

/**
 * Mesmo evento com outro título? ("Natal Luz da Mineiridade Barreiro 2026" x "Natal Luz da Mineiridade • Barreiro").
 * Precisa ser no mesmo dia; aí basta a mesma fonte ou títulos com a maior parte das palavras em comum.
 */
export function probablySame(a: Pick<ResearchedEvent, 'title' | 'startsAt' | 'sourceUrl'>, b: Pick<ResearchedEvent, 'title' | 'startsAt' | 'sourceUrl'>): boolean {
	if (a.startsAt.slice(0, 10) !== b.startsAt.slice(0, 10)) return false;
	const wordsA = words(a.title);
	const wordsB = words(b.title);
	const common = [...wordsA].filter((word) => wordsB.has(word)).length;
	const smaller = Math.min(wordsA.size, wordsB.size);
	if (sameUrl(a.sourceUrl, b.sourceUrl) && common > 0) return true;
	return smaller > 0 && common / smaller >= 0.7;
}

const sameUrl = (a: string, b: string) => a.replace(/[/#?]+$/, '') === b.replace(/[/#?]+$/, '');

export type LinkStatus = 'ok' | 'quebrado' | 'bloqueado' | 'erro';

/**
 * Situação do link pelo que o servidor respondeu.
 * - bloqueado: 401/403/429 ou desafio anti-robô (Sympla, Cloudflare): a página pode estar boa, confira no navegador.
 * - quebrado: 404/410, domínio inexistente, ou página de "não encontrado"/redirecionada para a inicial.
 */
export function classifyLink(response: { status: number; requestedUrl: string; finalUrl: string; title: string }): { status: LinkStatus; detail: string } {
	const { status, requestedUrl, finalUrl } = response;
	const title = normalizeText(response.title);
	if (status === 404 || status === 410) return { status: 'quebrado', detail: `HTTP ${status}` };
	if (status === 401 || status === 403 || status === 429 || /just a moment|attention required|access denied|captcha/.test(title))
		return { status: 'bloqueado', detail: `HTTP ${status}${title ? ` (${response.title.trim().slice(0, 60)})` : ''}` };
	if (status >= 500) return { status: 'erro', detail: `HTTP ${status}` };
	if (status >= 400) return { status: 'quebrado', detail: `HTTP ${status}` };
	if (/nao encontrad|not found|404|pagina inexistente|evento indisponivel|evento encerrado/.test(title))
		return { status: 'quebrado', detail: `página diz "${response.title.trim().slice(0, 60)}"` };
	const requested = new URL(requestedUrl);
	const final = new URL(finalUrl);
	if (requested.pathname.length > 1 && final.pathname.replace(/\/$/, '') === '' && requested.hostname.replace(/^www\./, '') === final.hostname.replace(/^www\./, ''))
		return { status: 'quebrado', detail: 'redirecionou para a página inicial' };
	return { status: 'ok', detail: finalUrl === requestedUrl ? `HTTP ${status}` : `HTTP ${status} → ${finalUrl}` };
}

/** Texto legível de um HTML (sem script/style/tags), para procurar a data. */
export function htmlToText(html: string): { title: string; text: string } {
	const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '';
	const text = html
		.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ')
		.replace(/<[^>]+>/g, ' ')
		.replace(/&nbsp;/g, ' ')
		.replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
		.replace(/\s+/g, ' ');
	// JSON-LD e meta tags costumam ter a data do evento mesmo quando o corpo é montado no navegador.
	const structured = [...html.matchAll(/"startDate"\s*:\s*"([^"]+)"|<meta[^>]+content="([^"]*\d{4}-\d{2}-\d{2}[^"]*)"/gi)].map((match) => match[1] ?? match[2]).join(' ');
	return { title: decodeEntities(title), text: `${text} ${structured}` };
}

const decodeEntities = (text: string) =>
	text.replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code))).replace(/&[a-z]+;/g, ' ');
