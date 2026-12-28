import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eventKinds, findEventKind, matchesShift } from './eventFilters.ts';

const kinds = (title: string, description: string | null = null, place: string | null = null) =>
	eventKinds({ title, description, place: place ? { name: place } : null });

test('deduz o tipo do evento pelo título, descrição e local', () => {
	assert.ok(kinds('Samba do Poeira Pura').includes('music'));
	assert.ok(kinds('Bloco da Meninada do Clic – Infantil • Carnaval de BH 2027').includes('carnival'));
	assert.ok(kinds('Bloco da Meninada do Clic – Infantil • Carnaval de BH 2027').includes('kids'));
	assert.ok(kinds('Pague 15 Leve 10 - Stand Up em BH').includes('stage'));
	assert.ok(kinds('As Madalenas', null, 'Teatro Sesiminas').includes('stage'), 'pelo nome do local');
	assert.ok(kinds('Missa do Natal do Senhor • Santuário Padre Eustáquio').includes('faith'));
	assert.ok(kinds('Mãos Gerais – Feira de Natal').includes('food'));
	assert.ok(kinds('Ginástica Localizada – CC Jardim Guanabara').includes('sport'));
	assert.ok(kinds('Oficina de Máscaras de Carnaval').includes('learn'));
	assert.ok(kinds('Réveillon Rancho Bill All Inclusive 2027').includes('newYear'));
	assert.deepEqual(kinds('Peixes'), [], 'sem palavra-chave, sem tipo');
	assert.equal(kinds('Peça em cartaz', 'Em cartaz até o Natal').includes('christmas'), false, 'Natal só com frase forte na descrição');
});

test('acha o tipo pelo slug do link', () => {
	assert.equal(findEventKind('musica'), 'music');
	assert.equal(findEventKind('xyz'), null);
});

test('turno no fuso de BH', () => {
	assert.ok(matchesShift('2026-12-28T08:00:00-03:00', 'morning'));
	assert.ok(matchesShift('2026-12-28T14:00:00-03:00', 'afternoon'));
	assert.ok(matchesShift('2026-12-28T20:00:00-03:00', 'night'));
	assert.ok(matchesShift('2026-12-31T00:00:01-03:00', 'night'), 'meia-noite de verdade');
	assert.equal(matchesShift('2026-12-28T00:00:00-03:00', 'night'), false, 'sem horário não entra em turno');
});

test('tipos iguais aos filtros do mapa, com Réveillon primeiro e Natal só na época', async () => {
	const { EVENT_KINDS, FEATURED_KINDS, isKindInSeason } = await import('./eventFilters.ts');
	assert.equal(EVENT_KINDS.newYear.label, 'Réveillon');
	assert.equal(EVENT_KINDS.kids.label, 'Com crianças');
	assert.ok(kinds('Popeye Run 5 km').includes('run'));
	assert.equal(FEATURED_KINDS[0], 'newYear');
	assert.ok(isKindInSeason('christmas', new Date('2026-12-20T12:00:00-03:00')));
	assert.equal(isKindInSeason('christmas', new Date('2026-12-28T12:00:00-03:00')), false);
	assert.ok(isKindInSeason('music', new Date('2026-12-28T12:00:00-03:00')));
});
