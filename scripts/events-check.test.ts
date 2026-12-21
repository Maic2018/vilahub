import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blocksFromMarkdown, classifyLink, htmlToText, invalidReasons, pageMentionsDay, probablySame } from './events-check.ts';

const event = { title: 'Show', startsAt: '2027-01-03T19:00:00-03:00', location: null, area: null, description: null, sourceUrl: 'https://exemplo.com/show' };

test('lê os blocos ```json do .md com a seção de cada um', () => {
	const md = ['# Agenda', '## Como usar', '## 1. Agenda com horário', '```json', JSON.stringify([event]), '```', '## 4. A confirmar', '```json', '[]', '```'].join('\n');
	const blocks = blocksFromMarkdown(md);
	assert.deepEqual(blocks.map((b) => [b.section, b.heading, b.events.length]), [[1, 'Agenda com horário', 1], [4, 'A confirmar', 0]]);
});

test('recusa evento sem data, sem fuso ou sem https', () => {
	assert.deepEqual(invalidReasons(event), []);
	assert.deepEqual(invalidReasons({ ...event, startsAt: null }), ['sem data (a confirmar)']);
	assert.deepEqual(invalidReasons({ ...event, startsAt: '2027-01-03T19:00:00' }), ['data inválida: 2027-01-03T19:00:00']);
	assert.deepEqual(invalidReasons({ ...event, sourceUrl: 'http://exemplo.com' }), ['fonte sem https']);
});

test('acha o dia do evento na página em vários formatos', () => {
	const day = '2027-01-03T19:00:00-03:00';
	for (const text of ['Dia 03/01 às 19h', 'sábado, 3/1', '3 de janeiro de 2027', '03 JAN', 'Domingo, 3º de Janeiro', '"startDate":"2027-01-03T19:00"'])
		assert.ok(pageMentionsDay(text, day), text);
	for (const text of ['13/01 às 19h', '03/11', '30 de janeiro', 'Ingressos a partir de R$ 3,01'])
		assert.ok(!pageMentionsDay(text, day), text);
});

test('mesmo evento com título diferente no mesmo dia', () => {
	const a = { title: 'Natal Luz da Mineiridade Barreiro 2026', startsAt: '2026-12-20T17:00:00-03:00', sourceUrl: 'https://sympla.com.br/a' };
	assert.ok(probablySame(a, { title: 'Natal Luz da Mineiridade • Barreiro', startsAt: '2026-12-20T10:00:00-03:00', sourceUrl: 'https://outro.com' }));
	assert.ok(!probablySame(a, { title: 'Natal Luz da Mineiridade • Barreiro', startsAt: '2026-12-21T10:00:00-03:00', sourceUrl: 'https://outro.com' }), 'outro dia');
	assert.ok(!probablySame(a, { title: 'Feira Hippie', startsAt: '2026-12-20T08:00:00-03:00', sourceUrl: 'https://outro.com' }));
	assert.ok(probablySame({ ...a, title: 'Cine Santa Tereza: Aurora' }, { title: 'Sessão Aurora', startsAt: a.startsAt, sourceUrl: 'https://sympla.com.br/a/' }), 'mesma fonte');
});

test('classifica o link pela resposta', () => {
	const ok = { status: 200, requestedUrl: 'https://x.com/evento/1', finalUrl: 'https://x.com/evento/1', title: 'Show' };
	assert.equal(classifyLink(ok).status, 'ok');
	assert.equal(classifyLink({ ...ok, status: 404 }).status, 'quebrado');
	assert.equal(classifyLink({ ...ok, status: 403 }).status, 'bloqueado');
	assert.equal(classifyLink({ ...ok, title: 'Just a moment...' }).status, 'bloqueado');
	assert.equal(classifyLink({ ...ok, title: 'Página não encontrada' }).status, 'quebrado');
	assert.equal(classifyLink({ ...ok, finalUrl: 'https://www.x.com/' }).status, 'quebrado');
	assert.equal(classifyLink({ ...ok, status: 503 }).status, 'erro');
});

test('tira o texto e as datas estruturadas do HTML', () => {
	const page = htmlToText('<title>Show &amp; Cia</title><script>var x = "03/01"</script><p>Sábado</p><script type="application/ld+json">{"startDate": "2027-01-03T19:00"}</script>');
	assert.equal(page.title, 'Show & Cia');
	assert.ok(page.text.includes('2027-01-03T19:00'));
});
