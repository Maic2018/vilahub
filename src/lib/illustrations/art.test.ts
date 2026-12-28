import assert from 'node:assert/strict';
import { test } from 'node:test';
import { artFor, artHtml, splitLeadingEmoji } from './art.ts';
import { CATEGORIES } from '../utils/portal/places.ts';
import { OCCASIONS } from '../utils/portal/occasions.ts';
import { EVENT_THEMES } from '../utils/portal/eventThemes.ts';

test('separa o emoji do começo do texto, com seletor de variação e emoji composto', () => {
	assert.deepEqual(splitLeadingEmoji('💬 Fale conosco'), { emoji: '💬', text: 'Fale conosco' });
	assert.deepEqual(splitLeadingEmoji('ℹ️ Sobre'), { emoji: 'ℹ️', text: 'Sobre' });
	assert.deepEqual(splitLeadingEmoji('👨‍👩‍👧 Com crianças'), { emoji: '👨‍👩‍👧', text: 'Com crianças' });
	assert.deepEqual(splitLeadingEmoji('Todos'), { emoji: null, text: 'Todos' });
});

test('todo tipo, ocasião e tema do mapa tem desenho; emoji sem desenho continua emoji', () => {
	for (const { emoji } of [...Object.values(CATEGORIES), ...Object.values(OCCASIONS), ...Object.values(EVENT_THEMES)]) {
		assert.ok(artFor(emoji), `sem desenho para ${emoji}`);
	}
	assert.match(artHtml('🗺️'), /^<svg viewBox="0 0 64 64"/);
	assert.equal(artHtml('🦄'), '🦄');
});

test('os enfeites de fundo de todos os climas são desenhos', async () => {
	const { moodFor } = await import('../utils/portal/moods.ts');
	const filters = ['date', 'night', 'kids', 'run', 'christmas', 'newYear', ...Object.keys(CATEGORIES)] as const;
	for (const filter of filters) {
		for (const emoji of moodFor(filter as never)!.emojis) assert.ok(artFor(emoji), `${filter}: sem desenho para ${emoji}`);
	}
});
