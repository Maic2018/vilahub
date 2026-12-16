import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moodFor } from './moods.ts';

test('cada filtro tem um clima; Todos e nenhum ficam no tema normal', () => {
	assert.equal(moodFor('all'), null);
	assert.equal(moodFor('none'), null);
	assert.match(moodFor('night')!.tiles, /brightness\(0\.7/, 'noite escurece o mapa');
	assert.match(moodFor('kids')!.card, /radial-gradient/, 'crianças: bolinhas');
	assert.match(moodFor('recreation')!.tiles, /hue-rotate\(104deg\)/, 'praças puxam para o verde (#16a34a ≈ 142°)');
});

test('texto do botão marcado continua legível', () => {
	assert.equal(moodFor('date')!.onAccent, '#ffffff');
	assert.equal(moodFor('education')!.onAccent, '#1e1240', 'amarelo pede texto escuro');
});
