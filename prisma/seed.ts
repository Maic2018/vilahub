import { PrismaClient } from '@prisma/client';

// Eventos de 2026 pesquisados na web, cada um conferido na fonte (sourceUrl).
// Sem horário divulgado = meia-noite, que a tela mostra como "horário não informado".
const PARQUE_JACQUES_COUSTEAU = 'way/111592818';

const RESEARCHED_EVENTS = [
	{
		title: 'Projeto Ambientar',
		startsAt: '2026-04-11T00:00:00-03:00',
		description:
			'Exposições, bate-papos, oficinas e trilhas guiadas sobre biodiversidade, clima, reciclagem e saúde, para todas as idades. Oficina gratuita sobre o iNaturalist das 9h às 11h.',
		sourceUrl:
			'https://prefeitura.pbh.gov.br/noticias/parque-no-bairro-betania-promove-atividades-de-lazer-e-exposicao-neste-fim-de-semana'
	},
	{
		title: '2º AvistAvis BH 2026 – observação de aves',
		startsAt: '2026-04-11T19:00:00-03:00',
		description: 'Observação de aves numa trilha de fácil acesso, das 19h às 23h. Gratuito, com inscrição e vagas limitadas.',
		sourceUrl: 'https://www.ecoavis.org.br/informa-es-do-evento-e-registro/2-avistavis-bh-2026-parque-jacques-cousteau-11-04-2026-sabado'
	},
	{
		title: 'Trilha Sensorial – Criando Memórias',
		startsAt: '2026-06-12T14:00:00-03:00',
		description: 'Trilha da programação do Dia Mundial do Meio Ambiente, das 14h às 15h30.',
		sourceUrl: 'https://portalbelohorizonte.com.br/eventos/vinculados/Parque%20Jacques%20Cousteau'
	},
	{
		title: 'Trilha guiada "Ver, Ouvir e Sentir"',
		startsAt: '2026-07-04T09:00:00-03:00',
		description:
			'Encontro próximo à administração do parque. Terreno irregular com leves subidas; não indicada para pessoas com mobilidade reduzida.',
		sourceUrl: 'https://prefeitura.pbh.gov.br/noticias/parque-jacques-cousteau-tera-trilha-guiada-no-proximo-domingo-13'
	},
	{
		title: 'Quintal de Histórias e Brincares (1ª edição)',
		startsAt: '2026-08-30T09:00:00-03:00',
		description: 'Contação de histórias, brincadeiras, música, leitura e atividades com a natureza, das 9h às 12h.',
		sourceUrl: 'https://balcaonews.com.br/2026/08/29/bh-tem-programacao-cultural-gratuita-neste-fim-de-semana/'
	},
	{
		title: 'Trilha de aniversário do Parque Jacques Cousteau',
		startsAt: '2026-09-22T14:00:00-03:00',
		description: 'Trilha em comemoração ao aniversário do parque, das 14h às 15h30.',
		sourceUrl: 'https://portalbelohorizonte.com.br/eventos/vinculados/Parque%20Jacques%20Cousteau'
	},
	{
		title: 'Ensaio didático em performance – Orquestra Sagrada Geração',
		startsAt: '2026-12-13T09:00:00-03:00',
		description: 'Apresentação e certificação dos alunos da Orquestra Parque Escola Sagrada Geração, das 9h às 12h.',
		sourceUrl: 'https://portalbelohorizonte.com.br/eventos/vinculados/Parque%20Jacques%20Cousteau'
	}
];

const prisma = new PrismaClient();

async function main() {
	const park = await prisma.place.findUnique({ where: { osmId: PARQUE_JACQUES_COUSTEAU } });
	if (!park) throw new Error('Parque Jacques Cousteau não encontrado. Rode antes: npm run import:osm');
	// O contorno do OSM põe o parque no Estrela do Oriente, mas a prefeitura diz "parque no bairro Betânia":
	// marcar a área faz os eventos aparecerem nos dois.
	const betania = await prisma.area.findUnique({ where: { slug: 'betania' } });

	// Recria só os eventos pesquisados do parque; os do import:events e os publicados pelo site ficam intactos.
	await prisma.event.deleteMany({ where: { placeId: park.id, sourceUrl: { not: null } } });
	await prisma.event.createMany({
		data: RESEARCHED_EVENTS.map((event) => ({
			...event,
			startsAt: new Date(event.startsAt),
			placeId: park.id,
			areaId: betania?.id ?? null
		}))
	});
	console.log(`Seed: ${RESEARCHED_EVENTS.length} eventos pesquisados cadastrados.`);
}

main()
	.catch((error) => {
		console.error(error);
		process.exitCode = 1;
	})
	.finally(() => prisma.$disconnect());
