import assert from 'node:assert/strict';
import { test } from 'node:test';
import { oncePerWeek, type ResearchedEvent } from './events-merge.ts';

const event = (title: string, startsAt: string, extra: Partial<ResearchedEvent> = {}): ResearchedEvent => ({
	title,
	startsAt,
	location: 'Praça da Liberdade',
	area: 'Funcionários',
	description: 'Atração de Natal.',
	sourceUrl: 'https://exemplo.com',
	...extra
});

test('atração diária vira uma entrada por semana (domingo a sábado), com os outros dias na descrição', () => {
	const daily = ['15', '16', '17', '19', '20', '21'].map((day) => event('Vila de Natal', `2026-12-${day}T10:00:00-03:00`));
	const merged = oncePerWeek(daily);
	assert.deepEqual(merged.map((e) => e.startsAt), ['2026-12-15T10:00:00-03:00', '2026-12-20T10:00:00-03:00']);
	assert.equal(merged[0].description, 'Atração de Natal. Também em 16/12, 17/12 e 19/12.');
	assert.equal(merged[1].description, 'Atração de Natal. Também em 21/12.');
});

test('atividade semanal, sessões no mesmo dia e eventos diferentes não mudam', () => {
	const weekly = ['15', '22', '29'].map((day) => event('Capoeira', `2026-12-${day}T19:00:00-03:00`));
	assert.equal(oncePerWeek(weekly).length, 3);

	const sameDay = [event('Echoes', '2026-12-19T16:00:00-03:00'), event('Echoes', '2026-12-19T20:00:00-03:00')];
	const merged = oncePerWeek(sameDay);
	assert.equal(merged.length, 1, 'duas sessões no mesmo dia: fica a primeira');
	assert.equal(merged[0].description, 'Atração de Natal. Outra sessão às 20h00.');

	const otherPlace = [event('Papai Noel', '2026-12-15T14:00:00-03:00'), event('Papai Noel', '2026-12-16T14:00:00-03:00', { area: 'Buritis' })];
	assert.equal(oncePerWeek(otherPlace).length, 2, 'mesmo título em outro bairro é outro evento');
});
