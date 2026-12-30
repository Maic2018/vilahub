import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dropPinUrl, roundPinUrl } from './pins.ts';

test('alfinete vira uma imagem SVG com o desenho e a cor, sem aspas que quebrem o HTML', () => {
	for (const url of [roundPinUrl('⭐', '#abc123'), dropPinUrl('🎄', '#abc123')]) {
		assert.match(url, /^data:image\/svg\+xml,/);
		assert.doesNotMatch(url, /["<>]/);
		const svg = decodeURIComponent(url.slice(url.indexOf(',') + 1));
		assert.match(svg, /#abc123/);
		assert.match(svg, /viewBox="0 0 64 64"/);
	}
	assert.match(decodeURIComponent(roundPinUrl('🦄', '#000')), /🦄/);
});
