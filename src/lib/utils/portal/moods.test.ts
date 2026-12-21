import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isChristmasSeason, moodFor } from './moods.ts';

test('cada filtro tem um clima; Todos e nenhum ficam no tema normal', () => {
	assert.equal(moodFor('all'), null);
	assert.equal(moodFor('none'), null);
	assert.ok(moodFor('date')!.emojis.includes('💕'), 'date: corações');
	assert.match(moodFor('kids')!.card, /radial-gradient/, 'crianças: bolinhas');
	assert.ok(moodFor('run')!.emojis.includes('🏃'), 'corrida');
	assert.ok(moodFor('christmas')!.emojis.includes('🎄'), 'Natal');
	assert.ok(moodFor('recreation')!.emojis.includes('🌳'), 'cada categoria tem os seus emojis');
});

test('texto do botão marcado continua legível', () => {
	assert.equal(moodFor('date')!.onAccent, '#ffffff');
	assert.equal(moodFor('education')!.onAccent, '#1e1240', 'amarelo pede texto escuro');
});

test('touca de Natal só de 1º/12 a 6/1', () => {
	assert.equal(isChristmasSeason(new Date(2026, 11, 1)), true);
	assert.equal(isChristmasSeason(new Date(2026, 11, 25)), true);
	assert.equal(isChristmasSeason(new Date(2027, 0, 6)), true);
	assert.equal(isChristmasSeason(new Date(2027, 0, 7)), false);
	assert.equal(isChristmasSeason(new Date(2026, 10, 30)), false);
	assert.equal(isChristmasSeason(new Date(2026, 6, 15)), false);
});
