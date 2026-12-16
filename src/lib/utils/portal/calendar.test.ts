import assert from 'node:assert/strict';
import { test } from 'node:test';
import { googleCalendarUrl } from './calendar.ts';

const PAGE = 'https://www.mundalera.com.br/mural/centro';
const EVENT = {
	title: 'Visita do Papai Noel, no Mercado; com fotos',
	description: 'Linha 1\nLinha 2',
	startsAt: '2026-12-16T13:00:00.000Z', // 10h em BH
	location: 'Avenida Augusto de Lima, 744',
	place: { id: 'p1', name: 'Mercado Central' }
};

test('evento sem horário (meia-noite em BH) vira dia inteiro', () => {
	const url = new URL(googleCalendarUrl({ ...EVENT, startsAt: '2026-12-31T03:00:00.000Z' }, PAGE));
	assert.equal(url.searchParams.get('dates'), '20261231/20270101');
});

test('link do Google Agenda já preenchido', () => {
	const url = new URL(googleCalendarUrl({ ...EVENT, place: null, description: null }, PAGE));
	assert.equal(url.hostname, 'calendar.google.com');
	assert.equal(url.searchParams.get('dates'), '20261216T130000Z/20261216T150000Z');
	assert.equal(url.searchParams.get('location'), 'Avenida Augusto de Lima, 744, Belo Horizonte - MG');
	assert.equal(url.searchParams.get('details'), `Visto no Mundalera: ${PAGE}`);
});

