import assert from 'node:assert/strict';
import { test } from 'node:test';
import { festiveSeason, moodFor } from './moods.ts';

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
	assert.equal(festiveSeason(new Date(2026, 11, 1)), 'christmas');
	assert.equal(festiveSeason(new Date(2026, 11, 25, 23)), 'christmas');
	assert.equal(festiveSeason(new Date(2026, 11, 26)), 'newYear');
	assert.equal(festiveSeason(new Date(2027, 0, 6)), 'newYear');
	assert.equal(festiveSeason(new Date(2027, 0, 7)), null);
	assert.equal(festiveSeason(new Date(2026, 10, 30)), null);
	assert.equal(festiveSeason(new Date(2026, 6, 15)), null);
});
