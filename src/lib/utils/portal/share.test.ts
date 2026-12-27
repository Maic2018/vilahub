import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eventShareText, placeShareText, whatsappShareUrl, shareLink } from './share.ts';

const EVENT = {
	title: 'Visita do Papai Noel ao Mercado Central',
	description: 'Papai Noel visita o Mercado Central a partir das 10h.',
	startsAt: '2026-12-16T13:00:00.000Z', // 10h em BH
	location: 'Avenida Augusto de Lima, 744',
	place: { id: 'p1', name: 'Mercado Central' },
	area: { slug: 'centro', name: 'Centro' }
};
const URL = 'https://www.mundalera.com.br/evento/visita-ecd344b6';

test('mensagem do evento: título em negrito, quando, onde, resumo e link', () => {
	assert.equal(
		eventShareText(EVENT, URL),
		[
			'🎉 *Visita do Papai Noel ao Mercado Central*',
			'',
			'🗓️ Quarta-feira, 16 de dezembro, às 10h',
			'📍 Mercado Central, Avenida Augusto de Lima, 744 (Centro)',
			'',
			'Papai Noel visita o Mercado Central a partir das 10h.',
			'',
			'👉 Detalhes e salvar na agenda:',
			URL
		].join('\n')
	);
});

test('sem local nem descrição, só o que existe; sem horário, só a data', () => {
	const text = eventShareText({ ...EVENT, description: null, location: null, place: null, area: null, startsAt: '2026-12-31T03:00:00.000Z' }, URL);
	assert.equal(text, ['🎉 *Visita do Papai Noel ao Mercado Central*', '', '🗓️ Quinta-feira, 31 de dezembro', '', '👉 Detalhes e salvar na agenda:', URL].join('\n'));
});

test('descrição longa é cortada numa palavra', () => {
	const text = eventShareText({ ...EVENT, description: 'palavra '.repeat(60) }, URL);
	const summary = text.split('\n')[5];
	assert.ok(summary.length <= 201 && summary.endsWith('palavra…'), summary);
	assert.match(whatsappShareUrl('a b'), /^https:\/\/wa\.me\/\?text=a%20b$/);
});

test('mensagem do lugar: nome em negrito, categoria, endereço, telefone e link', () => {
	const place = {
		name: 'Amadeus',
		category: 'food' as const,
		description: null,
		address: 'Rua Alagoas, 699',
		phone: '(31) 3333-4444',
		whatsapp: null,
		community: null,
		neighborhood: 'Savassi'
	};
	const link = 'https://www.mundalera.com.br/lugar/amadeus-1a2b3c4d';
	assert.equal(
		placeShareText(place, link),
		['📍 *Amadeus*', '🍽️ Bares e restaurantes', '', '🏠 Rua Alagoas, 699 · Savassi, Belo Horizonte', '📞 (31) 3333-4444', '', '👉 Ver no mapa e como chegar:', link].join('\n')
	);
	assert.match(placeShareText({ ...place, address: null, neighborhood: null, phone: null }, link), /🏠 Belo Horizonte\n\n👉/);

	const typed = placeShareText({ ...place, description: 'Restaurante' }, link);
	assert.match(typed, /^📍 \*Amadeus\*\n🍽️ Restaurante\n/, 'descrição que é só o tipo vira a linha da categoria');
	assert.doesNotMatch(typed, /\n\nRestaurante\n/);
	assert.match(placeShareText({ ...place, description: 'Massas frescas. Aberto aos domingos.' }, link), /\n\nMassas frescas\. Aberto aos domingos\.\n/);
});

test('link compartilhado leva UTM de compartilhamento', () => {
	assert.equal(
		shareLink('https://www.mundalera.com.br/lugar/amadeus-1a2b3c4d', 'place'),
		'https://www.mundalera.com.br/lugar/amadeus-1a2b3c4d?utm_source=compartilhar&utm_medium=social&utm_content=lugar'
	);
	assert.match(shareLink('https://www.mundalera.com.br/evento/x?a=1', 'event'), /\?a=1&utm_source=compartilhar&utm_medium=social&utm_content=evento$/);
});
