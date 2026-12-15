import assert from 'node:assert/strict';
import { test } from 'node:test';
import { matchesPlaceFilter, occasionFromSearch, placeOccasions } from './occasions.ts';

test('ocasiões saem do tipo do ponto', () => {
	assert.deepEqual(placeOccasions({ category: 'food', description: 'Restaurante' }), ['date']);
	assert.deepEqual(placeOccasions({ category: 'food', description: 'Bar' }), ['night']);
	assert.deepEqual(placeOccasions({ category: 'recreation', description: 'Praça / parque' }), ['kids']);
	assert.deepEqual(placeOccasions({ category: 'tourism', description: null }), ['date']);
	assert.deepEqual(placeOccasions({ category: 'food', description: 'Lanchonete' }), []);
});

test('filtro aceita Todos, categoria e ocasião', () => {
	const bar = { category: 'food' as const, occasions: ['night' as const] };
	assert.ok(matchesPlaceFilter(bar, 'all'));
	assert.equal(matchesPlaceFilter(bar, 'none'), false);
	assert.ok(matchesPlaceFilter(bar, 'food'));
	assert.ok(matchesPlaceFilter(bar, 'night'));
	assert.equal(matchesPlaceFilter(bar, 'date'), false);
});

test('busca em linguagem natural vira ocasião', () => {
	assert.equal(occasionFromSearch('lugar pra date'), 'date');
	assert.equal(occasionFromSearch('Rolê sexta'), 'night');
	assert.equal(occasionFromSearch('happy hour'), 'night');
	assert.equal(occasionFromSearch('passeio com as crianças'), 'kids');
	assert.equal(occasionFromSearch('padaria'), null);
	assert.equal(occasionFromSearch('Datena'), null, 'só palavra inteira');
});
