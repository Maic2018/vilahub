import assert from 'node:assert/strict';
import { test } from 'node:test';
import { countPlaceTypes, findPlaceType, isOfType, placeTypeFor, placeTypePath } from './placeTypes.ts';

test('cada tipo tem um endereço próprio, sem repetir', () => {
	assert.equal(findPlaceType('para-date')?.filter, 'date');
	assert.equal(findPlaceType('bares-e-restaurantes')?.filter, 'food');
	assert.equal(findPlaceType('nao-existe'), undefined);
	assert.equal(placeTypeFor('kids').slug, 'com-criancas');
	assert.equal(placeTypePath('para-date'), '/lugares/por-tipo/para-date');
	assert.equal(placeTypePath('para-date', 'savassi'), '/lugares/savassi/para-date');
});

test('o lugar entra na ocasião e na categoria dele', () => {
	const restaurant = { category: 'food' as const, description: 'Restaurante' };
	assert.ok(isOfType(restaurant, findPlaceType('para-date')!));
	assert.ok(isOfType(restaurant, findPlaceType('bares-e-restaurantes')!));
	assert.ok(!isOfType(restaurant, findPlaceType('noite-agitada')!));

	const counts = countPlaceTypes([restaurant, { category: 'food', description: 'Bar' }]);
	assert.equal(counts['para-date'], 1);
	assert.equal(counts['noite-agitada'], 1);
	assert.equal(counts['bares-e-restaurantes'], 2);
	assert.equal(counts['comercio'], 0);
});
