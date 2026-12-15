import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRateLimiter } from './rate-limit.ts';

test('bloqueia acima do limite e libera quando a janela passa', () => {
	const isAllowed = createRateLimiter(2, 1000);
	assert.ok(isAllowed('ip-a', 0));
	assert.ok(isAllowed('ip-a', 100));
	assert.equal(isAllowed('ip-a', 200), false);
	assert.ok(isAllowed('ip-b', 200), 'cada IP tem seu próprio limite');
	assert.ok(isAllowed('ip-a', 1100), 'o primeiro envio saiu da janela');
});
