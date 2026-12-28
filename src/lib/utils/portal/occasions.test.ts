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

test('lugar para ver a virada: mirante, orla, rooftop; supermercado e igreja não', () => {
	const tags = (name: string, category: Parameters<typeof placeOccasions>[0]['category']) => placeOccasions({ name, category, description: null });
	for (const [name, category] of [['Mirante do Mangabeiras', 'tourism'], ['Praça do Papa', 'tourism'], ['Eleve Rooftop', 'food'], ['Picco SkyBar and Food', 'food'], ['Lagoa da Pampulha', 'tourism'], ['Praça do Mirante da Garça', 'recreation']] as const)
		assert.ok(tags(name, category).includes('newYear'), name);
	for (const [name, category] of [['Mirante', 'store'], ['Capela Presbiteriana do Belvedere', 'religion'], ['Bar do Orlando', 'food']] as const)
		assert.ok(!tags(name, category).includes('newYear'), name);
	assert.ok(matchesPlaceFilter({ category: 'tourism', occasions: ['newYear'] }, 'newYear'));
	assert.equal(matchesPlaceFilter({ category: 'tourism', occasions: [] }, 'newYear'), false);
	assert.equal(matchesPlaceFilter({ category: 'tourism', occasions: ['newYear'] }, 'run'), false);
});
