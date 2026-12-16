import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calendarFileName, eventCalendarFile, googleCalendarUrl } from './calendar.ts';

const PAGE = 'https://www.mundalera.com.br/mural/centro';
const EVENT = {
	id: 'abc-123',
	title: 'Visita do Papai Noel, no Mercado; com fotos',
	description: 'Linha 1\nLinha 2',
	startsAt: '2026-12-16T13:00:00.000Z', // 10h em BH
	location: 'Avenida Augusto de Lima, 744',
	place: { id: 'p1', name: 'Mercado Central' }
};

test('.ics com horário: início em UTC e 2 horas de duração', () => {
	const ics = eventCalendarFile(EVENT, PAGE, new Date('2026-12-15T00:00:00Z'));
	assert.match(ics, /^BEGIN:VCALENDAR\r\n/);
	assert.match(ics, /\r\nDTSTART:20261216T130000Z\r\n/);
	assert.match(ics, /\r\nDTEND:20261216T150000Z\r\n/);
	assert.match(ics, /\r\nSUMMARY:Visita do Papai Noel\\, no Mercado\\; com fotos\r\n/);
	const unfolded = ics.replace(/\r\n /g, '');
	assert.match(unfolded, /LOCATION:Mercado Central\\, Avenida Augusto de Lima\\, 744\\, Belo Horizonte - MG/);
	assert.match(ics, /UID:abc-123@mundalera\.com\.br/);
	assert.ok(ics.split('\r\n').every((line) => [...line].length <= 75), 'linhas dobradas em 75');
});

test('.ics sem horário (meia-noite em BH) vira evento de dia inteiro', () => {
	const ics = eventCalendarFile({ ...EVENT, startsAt: '2026-12-31T03:00:00.000Z' }, PAGE);
	assert.match(ics, /DTSTART;VALUE=DATE:20261231\r\n/);
	assert.match(ics, /DTEND;VALUE=DATE:20270101\r\n/);
});

test('link do Google Agenda já preenchido', () => {
	const url = new URL(googleCalendarUrl({ ...EVENT, place: null, description: null }, PAGE));
	assert.equal(url.hostname, 'calendar.google.com');
	assert.equal(url.searchParams.get('dates'), '20261216T130000Z/20261216T150000Z');
	assert.equal(url.searchParams.get('location'), 'Avenida Augusto de Lima, 744, Belo Horizonte - MG');
	assert.equal(url.searchParams.get('details'), `Visto no Mundalera: ${PAGE}`);
});

test('nome do arquivo a partir do título', () => {
	assert.equal(calendarFileName('Visita do Papai Noel!'), 'visita-do-papai-noel.ics');
	assert.equal(calendarFileName('!!!'), 'evento.ics');
});
