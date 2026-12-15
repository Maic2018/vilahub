/**
 * Carrega eventos pesquisados (com fonte) de arquivos JSON ou pastas com JSON:
 * npm run import:events -- scripts/events-bh-2026-12.json scripts/events-research
 * Rodar de novo não duplica: o mesmo título no mesmo horário é atualizado.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { normalizeText } from '../src/lib/utils/portal/places.ts';
import { oncePerWeek, type ResearchedEvent } from './events-merge.ts';

const prisma = new PrismaClient();

async function main() {
	// Pasta = todos os .json dentro dela (o cmd do Windows não expande *.json).
	const files = process.argv
		.slice(2)
		.flatMap((path) => (statSync(path).isDirectory() ? readdirSync(path).map((name) => join(path, name)) : [path]))
		.filter((file) => file.endsWith('.json'));
	if (!files.length) throw new Error('Informe os arquivos: npm run import:events -- scripts/eventos.json');
	const read: ResearchedEvent[] = files.flatMap((file) => JSON.parse(readFileSync(file, 'utf8')));
	const events = oncePerWeek(read);
	if (events.length < read.length) console.log(`${read.length - events.length} repetições da mesma atração na mesma semana viraram "Também em ...".`);

	const areas = await prisma.area.findMany({ select: { id: true, name: true } });
	// Sem acento e sem maiúscula: "Sao Geraldo" e "São Geraldo" são a mesma área.
	const areaIdByName = new Map(areas.map((area) => [normalizeText(area.name), area.id]));
	let created = 0;
	let updated = 0;

	for (const event of events) {
		const startsAt = new Date(event.startsAt);
		if (!event.title || Number.isNaN(startsAt.getTime()) || !event.sourceUrl?.startsWith('https://'))
			throw new Error(`Evento inválido (precisa de título, data e fonte https): ${JSON.stringify(event)}`);

		const areaId = (event.area && areaIdByName.get(normalizeText(event.area))) || null;
		if (event.area && !areaId) console.log(`Área "${event.area}" não existe no mapa: "${event.title}" aparece só em Toda BH.`);

		const data = { title: event.title, startsAt, location: event.location || null, description: event.description || null, sourceUrl: event.sourceUrl, areaId };
		const existing = await prisma.event.findFirst({ where: { title: event.title, startsAt }, select: { id: true } });
		if (existing) {
			await prisma.event.update({ where: { id: existing.id }, data });
			updated++;
		} else {
			await prisma.event.create({ data });
			created++;
		}
	}
	console.log(`${events.length} eventos lidos: ${created} novos, ${updated} atualizados.`);
}

main()
	.catch((error) => {
		console.error(error);
		process.exitCode = 1;
	})
	.finally(() => prisma.$disconnect());
