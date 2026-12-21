/**
 * Confere eventos pesquisados (por nós ou por outra IA) antes do import:
 *   npm run check:events -- pesquisa.md --sections 1,2 --out scripts/events-research/2027-01-x.json --report relatorio.md
 *
 * Aceita .md (lê os blocos ```json; --sections escolhe quais "## N." entram) e .json. Para cada evento:
 * - formato: título, data com fuso e fonte https (o que o import exige);
 * - área: o nome existe no mapa? (sem área conhecida, o evento só aparece em Toda BH);
 * - repetido: igual a outro do arquivo, ou provavelmente o mesmo de um evento já no banco com outro título;
 * - link: abre? (404, domínio inexistente, "página não encontrada", redirecionou para a inicial = quebrado);
 *   bloqueado (403, anti-robô) não dá para saber: confira no navegador;
 * - data: o dia do evento aparece na página da fonte? (IA às vezes troca a data ou usa a do ano passado).
 * --out grava só os aprovados (formato válido, não repetido, link não quebrado); com --strict, também exige
 * a data na página. --no-links pula a parte de rede.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { PrismaClient } from '@prisma/client';
import { normalizeText } from '../src/lib/utils/portal/places.ts';
import type { ResearchedEvent } from './events-merge.ts';
import { blocksFromMarkdown, classifyLink, htmlToText, invalidReasons, pageMentionsDay, probablySame, type LinkStatus, type RawEvent } from './events-check.ts';

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';
const TIMEOUT_MS = 20_000;
const CONCURRENCY = 8; // sites ao mesmo tempo
const PER_HOST = 2;
const HOST_PAUSE_MS = 1_000;
const RETRIES_429 = 4;
const MAX_BODY = 3_000_000;

interface Options {
	files: string[];
	sections: number[] | null;
	out: string | null;
	report: string | null;
	links: boolean;
	strict: boolean;
}

function parseArgs(args: string[]): Options {
	const options: Options = { files: [], sections: null, out: null, report: null, links: true, strict: false };
	for (let i = 0; i < args.length; i++) {
		const arg = args[i];
		if (arg === '--sections') options.sections = args[++i].split(',').map(Number);
		else if (arg === '--out') options.out = args[++i];
		else if (arg === '--report') options.report = args[++i];
		else if (arg === '--no-links') options.links = false;
		else if (arg === '--strict') options.strict = true;
		else options.files.push(arg);
	}
	if (!options.files.length) throw new Error('Informe os arquivos: npm run check:events -- pesquisa.md --sections 1,2 --out saida.json');
	return options;
}

interface Checked {
	event: RawEvent;
	section: number;
	problems: string[];
	warnings: string[];
	/** Já existe no banco com o mesmo título e horário: o import só atualiza. */
	updates: boolean;
}

interface LinkResult {
	status: LinkStatus;
	detail: string;
	/** Texto da página; null quando não é HTML (PDF, imagem): aí a data não é conferida. */
	text: string | null;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function checkLink(url: string): Promise<LinkResult> {
	for (let attempt = 1; ; attempt++) {
		try {
			const response = await fetch(url, {
				redirect: 'follow',
				signal: AbortSignal.timeout(TIMEOUT_MS),
				headers: { 'user-agent': USER_AGENT, accept: 'text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8', 'accept-language': 'pt-BR,pt;q=0.9' }
			});
			// Muitos pedidos seguidos (a Sympla responde 429 depois de umas dezenas): espera e tenta de novo.
			if (response.status === 429 && attempt < RETRIES_429) {
				await response.body?.cancel();
				await sleep((Number(response.headers.get('retry-after')) || 15 * attempt) * 1000);
				continue;
			}
			const isHtml = (response.headers.get('content-type') ?? '').includes('html');
			const body = isHtml ? (await response.text()).slice(0, MAX_BODY) : (await response.body?.cancel(), '');
			const page = htmlToText(body);
			return { ...classifyLink({ status: response.status, requestedUrl: url, finalUrl: response.url || url, title: page.title }), text: isHtml ? page.text : null };
		} catch (error) {
			const cause = (error as { cause?: { code?: string } }).cause?.code ?? (error as Error).name;
			if (cause === 'ENOTFOUND') return { status: 'quebrado', detail: 'domínio não existe', text: null };
			if (attempt >= 2) return { status: 'erro', detail: cause === 'TimeoutError' ? 'não respondeu em 20s' : String(cause), text: null };
		}
	}
}

/** Vários sites ao mesmo tempo, mas cada site devagar (PER_HOST por vez, com pausa) para não ser bloqueado. */
async function checkLinks(urls: string[]) {
	const results = new Map<string, LinkResult>();
	const byHost = [...Map.groupBy(urls, (url) => new URL(url).hostname.replace(/^www\./, '')).values()];
	let done = 0;
	const runHost = async (hostUrls: string[]) => {
		const queue = [...hostUrls];
		await Promise.all(
			Array.from({ length: PER_HOST }, async () => {
				for (let url = queue.shift(); url; url = queue.shift()) {
					results.set(url, await checkLink(url));
					if (++done % 25 === 0 || done === urls.length) process.stdout.write(`\r  links: ${done}/${urls.length}`);
					if (queue.length) await sleep(HOST_PAUSE_MS);
				}
			})
		);
	};
	const hosts = [...byHost].sort((a, b) => b.length - a.length);
	await Promise.all(
		Array.from({ length: CONCURRENCY }, async () => {
			for (let host = hosts.shift(); host; host = hosts.shift()) await runHost(host);
		})
	);
	process.stdout.write('\n');
	return results;
}

async function main() {
	const options = parseArgs(process.argv.slice(2));
	const raw = options.files.flatMap((file) => {
		const content = readFileSync(file, 'utf8');
		const blocks = file.endsWith('.md') ? blocksFromMarkdown(content) : [{ section: 0, heading: file, events: JSON.parse(content) as RawEvent[] }];
		return blocks.filter((block) => !options.sections || options.sections.includes(block.section)).flatMap((block) => block.events.map((event) => ({ event, section: block.section })));
	});
	console.log(`${raw.length} eventos lidos${options.sections ? ` (seções ${options.sections.join(', ')})` : ''}.`);

	const prisma = new PrismaClient();
	const areas = await prisma.area.findMany({ select: { name: true } });
	const datedStarts = raw.map(({ event }) => event.startsAt && Date.parse(event.startsAt)).filter((time): time is number => !!time && !Number.isNaN(time));
	const inDb = datedStarts.length
		? await prisma.event.findMany({
				where: { startsAt: { gte: new Date(Math.min(...datedStarts) - 86_400_000), lte: new Date(Math.max(...datedStarts) + 86_400_000) } },
				select: { title: true, startsAt: true, sourceUrl: true }
			})
		: [];
	await prisma.$disconnect();

	const areaNames = new Set(areas.map((area) => normalizeText(area.name)));
	// Dia local (fuso de BH) dos eventos do banco, no mesmo formato do startsAt pesquisado.
	const localIso = (date: Date) => new Date(date.getTime() - 3 * 3_600_000).toISOString().slice(0, 19) + '-03:00';
	const dbEvents = inDb.map((event) => ({ title: event.title, startsAt: localIso(event.startsAt), time: event.startsAt.getTime(), sourceUrl: event.sourceUrl ?? '' }));
	const dbByDay = Map.groupBy(dbEvents, (event) => event.startsAt.slice(0, 10));

	const seen = new Set<string>();
	const checked: Checked[] = raw.map(({ event, section }) => {
		const problems = invalidReasons(event);
		const warnings: string[] = [];
		let updates = false;
		if (!problems.length) {
			const dated = event as ResearchedEvent;
			const key = `${normalizeText(dated.title)}|${Date.parse(dated.startsAt)}`;
			if (seen.has(key)) problems.push('repetido no arquivo');
			seen.add(key);
			const sameDay = dbByDay.get(dated.startsAt.slice(0, 10)) ?? [];
			updates = sameDay.some((db) => db.title === dated.title && db.time === Date.parse(dated.startsAt));
			const twin = !updates && sameDay.find((db) => probablySame(dated, db));
			if (twin) problems.push(`provavelmente já está no banco como "${twin.title}" (${twin.startsAt.slice(11, 16)})`);
		}
		if (event.area && !areaNames.has(normalizeText(event.area))) warnings.push(`área "${event.area}" não existe no mapa (fica só em Toda BH)`);
		if (/a confirmar/i.test(event.location ?? '')) warnings.push('local a confirmar');
		return { event, section, problems, warnings, updates };
	});

	const links = new Map<string, LinkResult>();
	if (options.links) {
		const urls = [...new Set(checked.filter((item) => !item.problems.length).map((item) => item.event.sourceUrl))];
		console.log(`Testando ${urls.length} links (${CONCURRENCY} sites por vez, ${PER_HOST} pedidos por site)...`);
		for (const [url, result] of await checkLinks(urls)) links.set(url, result);
		for (const item of checked) {
			const link = links.get(item.event.sourceUrl);
			if (!link || item.problems.length) continue;
			if (link.status === 'quebrado') item.problems.push(`link quebrado: ${link.detail}`);
			else if (link.status !== 'ok') item.warnings.push(`link ${link.status}: ${link.detail}`);
			else if (link.text !== null && !pageMentionsDay(link.text, item.event.startsAt!)) {
				if (options.strict) item.problems.push('o dia do evento não aparece na página da fonte');
				else item.warnings.push('o dia do evento não aparece na página da fonte');
			}
		}
	}

	const approved = checked.filter((item) => !item.problems.length);
	const count = (predicate: (item: Checked) => boolean) => checked.filter(predicate).length;
	const linkCount = (status: LinkStatus) => [...links.values()].filter((link) => link.status === status).length;
	const summary = [
		`Eventos: ${checked.length} lidos, ${approved.length} aprovados (${count((item) => !item.problems.length && item.updates)} já no banco, só atualizam), ${checked.length - approved.length} recusados.`,
		`Recusados: ${count((item) => item.problems.some((p) => p.startsWith('sem data')))} sem data, ${count((item) => item.problems.some((p) => p.startsWith('provavelmente')))} já no banco com outro título, ${count((item) => item.problems.some((p) => p.startsWith('link quebrado')))} com link quebrado, ${count((item) => item.problems.some((p) => p.startsWith('o dia')))} sem a data na página, ${count((item) => item.problems.some((p) => p.startsWith('repetido') || p.startsWith('data inválida') || p.startsWith('fonte') || p.startsWith('sem título')))} com formato inválido ou repetidos.`,
		links.size ? `Links: ${links.size} testados: ${linkCount('ok')} ok, ${linkCount('quebrado')} quebrados, ${linkCount('bloqueado')} bloqueados (conferir no navegador), ${linkCount('erro')} com erro/sem resposta.` : 'Links: não testados (--no-links).',
		`Avisos nos aprovados: ${count((item) => !item.problems.length && item.warnings.some((w) => w.startsWith('o dia')))} sem a data na página, ${count((item) => !item.problems.length && item.warnings.some((w) => w.startsWith('área')))} com área fora do mapa, ${count((item) => !item.problems.length && item.warnings.some((w) => w.startsWith('link')))} com link bloqueado/erro.`
	];
	console.log(summary.join('\n'));

	if (options.out) {
		const events: ResearchedEvent[] = approved.map(({ event }) => ({ ...event, startsAt: event.startsAt! }));
		writeFileSync(options.out, JSON.stringify(events, null, '\t') + '\n');
		console.log(`${events.length} aprovados gravados em ${options.out}`);
	}
	if (options.report) {
		const line = (item: Checked, notes: string[]) => `- ${item.event.startsAt?.slice(0, 16).replace('T', ' ') ?? 'sem data'} · ${item.event.title} · ${notes.join('; ')} · ${item.event.sourceUrl}`;
		const report = [
			'# Conferência de eventos',
			'',
			...summary.map((text) => `- ${text}`),
			'',
			'## Recusados',
			'',
			...checked.filter((item) => item.problems.length).map((item) => line(item, item.problems)),
			'',
			'## Aprovados com aviso',
			'',
			...approved.filter((item) => item.warnings.length).map((item) => line(item, item.warnings)),
			''
		];
		writeFileSync(options.report, report.join('\n'));
		console.log(`Relatório em ${options.report}`);
	}
}

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});
