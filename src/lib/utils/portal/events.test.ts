import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eventDateParts, formatEventDate, muralRange, formatSuggestionEmail, hasHappened, isInPeriod, matchesEventSearch, validateEventInput } from './events.ts';

const NOW = new Date('2026-12-14T15:00:00-03:00');

test('separa eventos por dia, mês e ano no fuso de BH', () => {
	// NOW é segunda, 14/12: a semana vai de domingo, 13/12, a sábado, 19/12.
	assert.ok(isInPeriod('2026-12-13T09:00:00-03:00', 'week', NOW), 'o domingo que passou é desta semana');
	assert.ok(isInPeriod('2026-12-19T23:30:00-03:00', 'week', NOW), 'sábado à noite em BH ainda é esta semana');
	assert.equal(isInPeriod('2026-12-20T00:30:00-03:00', 'week', NOW), false, 'domingo seguinte já é a próxima semana');
	assert.equal(isInPeriod('2026-12-12T22:00:00-03:00', 'week', NOW), false, 'sábado anterior é a semana passada');
	const saturday = new Date('2026-12-19T22:00:00-03:00');
	assert.ok(isInPeriod('2026-12-13T10:00:00-03:00', 'week', saturday), 'no sábado, o domingo ainda é esta semana');
	const sunday = new Date('2026-12-13T01:00:00-03:00');
	assert.ok(isInPeriod('2026-12-19T10:00:00-03:00', 'week', sunday), 'no domingo de madrugada, a semana já começou');
	assert.ok(isInPeriod('2026-12-01T10:00:00-03:00', 'month', NOW));
	assert.equal(isInPeriod('2026-11-30T10:00:00-03:00', 'month', NOW), false);
	assert.ok(isInPeriod('2026-04-11T19:00:00-03:00', 'year', NOW));
	assert.equal(isInPeriod('2027-01-01T10:00:00-03:00', 'year', NOW), false);
	assert.ok(isInPeriod('2027-01-31T21:00:00-03:00', 'nextMonth', NOW), 'em dezembro, o próximo mês é janeiro do ano seguinte');
	assert.equal(isInPeriod('2026-12-31T21:00:00-03:00', 'nextMonth', NOW), false);
	assert.equal(isInPeriod('2027-02-01T10:00:00-03:00', 'nextMonth', NOW), false);
	assert.ok(isInPeriod('2026-12-05T10:00:00-03:00', 'nextMonth', new Date('2026-11-30T23:30:00-03:00')), 'novembro → dezembro, no fuso de BH');
});

test('marca como encerrado só o que foi antes de hoje', () => {
	assert.ok(hasHappened('2026-12-13T09:00:00-03:00', NOW));
	assert.equal(hasHappened('2026-12-14T09:00:00-03:00', NOW), false);
});

test('mostra o horário, exceto quando não foi informado', () => {
	assert.match(formatEventDate('2026-04-11T19:00:00-03:00'), /19:00$/);
	assert.doesNotMatch(formatEventDate('2026-04-11T00:00:00-03:00'), /00:00/);
	// Meia-noite de verdade: gravada às 00:00:01.
	assert.match(formatEventDate('2027-01-01T00:00:01-03:00'), /00:00$/);
	assert.equal(eventDateParts('2027-01-01T00:00:01-03:00').time, '0h');
	assert.equal(eventDateParts('2027-01-01T00:00:00-03:00').time, null);
});

test('valida o que qualquer pessoa envia pelo site', () => {
	const valid = validateEventInput({ title: '  Feira  ', startsAt: '2026-12-20T10:00:00-03:00', description: '', neighborhood: 'Betânia', street: ' Rua Úrsula Paulino ' }, NOW);
	assert.ok('data' in valid);
	assert.equal(valid.data.title, 'Feira');
	assert.equal(valid.data.description, null);
	assert.equal(valid.data.street, 'Rua Úrsula Paulino');

	const inBetania = { title: 'Feira', startsAt: '2026-12-20T10:00', neighborhood: 'Betânia' };
	assert.ok('error' in validateEventInput({ ...inBetania, neighborhood: undefined }, NOW));
	assert.ok('data' in validateEventInput({ ...inBetania, neighborhood: 'Savassi' }, NOW), 'qualquer bairro da cidade');
	assert.ok('data' in validateEventInput({ ...inBetania, neighborhood: 'Betânia'.normalize('NFD') }, NOW));
	assert.ok('error' in validateEventInput({ ...inBetania, street: 'R'.repeat(121) }, NOW));

	assert.ok('error' in validateEventInput(null, NOW));
	assert.ok('error' in validateEventInput({ title: 'ab', startsAt: '2026-12-20T10:00', neighborhood: 'Betânia' }, NOW));
	assert.ok('error' in validateEventInput({ title: 'Feira', startsAt: 'amanhã', neighborhood: 'Betânia' }, NOW));
	assert.ok('error' in validateEventInput({ title: 'Feira', startsAt: '2099-01-01T10:00', neighborhood: 'Betânia' }, NOW));
	assert.ok('error' in validateEventInput({ title: 'x'.repeat(121), startsAt: '2026-12-20T10:00', neighborhood: 'Betânia' }, NOW));
});

test('monta o email de sugestão sem deixar o título quebrar o assunto', () => {
	const email = formatSuggestionEmail(
		{
			title: 'Feira\r\nBcc: alguem@exemplo.com',
			description: null,
			startsAt: new Date('2026-12-20T10:00:00-03:00'),
			neighborhood: 'Betânia',
			street: 'Rua A',
			location: 'nº 10',
			placeId: 'abc'
		},
		'Parque Jacques Cousteau'
	);
	assert.equal(email.subject, '[Mundalera] Sugestão de evento: Feira Bcc: alguem@exemplo.com');
	assert.match(email.text, /Ponto do mapa: Parque Jacques Cousteau/);
	assert.match(email.text, /Data: .*20 de dezembro de 2026 · 10:00/);
	assert.match(email.text, /startsAt = 2026-12-20T13:00:00.000Z/);
	assert.match(email.text, /location = Rua A - nº 10 - Betânia/);
});

test('busca do mural: todas as palavras, sem acento, em qualquer campo', () => {
	const event = { title: 'Baile da Comunidade', description: 'Funk e pagode', location: 'Quadra', place: null, area: { slug: 'aglomerado-da-serra', name: 'Aglomerado da Serra' } };
	assert.ok(matchesEventSearch(event, ''), 'busca vazia mostra tudo');
	assert.ok(matchesEventSearch(event, '  FUNK  serra '), 'palavras em campos diferentes, maiúsculas e espaços');
	assert.ok(matchesEventSearch({ ...event, title: 'Feira de Natal' }, 'natal feira'), 'ordem não importa');
	assert.ok(matchesEventSearch({ ...event, title: 'Missa na Praça' }, 'praca'), 'sem acento');
	assert.equal(matchesEventSearch(event, 'funk barreiro'), false, 'todas as palavras precisam aparecer');
});

test('separa a data do evento em pedaços para o cartaz do mural, no fuso de BH', () => {
	assert.deepEqual(eventDateParts('2026-12-16T13:00:00Z', NOW), { weekday: 'qua', day: '16', month: 'dez', time: '10h', today: false });
	assert.equal(eventDateParts('2026-12-14T22:30:00-03:00', NOW).time, '22h30');
	assert.equal(eventDateParts('2026-12-14T22:30:00-03:00', NOW).today, true, '01:30 UTC do dia 15 ainda é dia 14 em BH');
	assert.equal(eventDateParts('2026-12-20T00:00:00-03:00', NOW).time, null, 'meia-noite = horário não informado');
});

test('o mural carrega a semana e o ano de hoje, passando do ano na virada', () => {
	// Dezembro: o próximo mês (janeiro) entra.
	assert.deepEqual(muralRange(NOW), { from: '2026-01-01', to: '2027-01-31' });
	assert.deepEqual(muralRange(new Date('2026-06-10T12:00:00-03:00')), { from: '2026-01-01', to: '2026-12-31' });
	// Sexta, 1º/1/2027: a semana começou no domingo, 27/12.
	assert.deepEqual(muralRange(new Date('2027-01-01T12:00:00-03:00')), { from: '2026-12-27', to: '2027-12-31' });
});
