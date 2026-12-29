import assert from 'node:assert/strict';
import { test } from 'node:test';
import { registerVisit } from './visits.ts';

const at = (iso: string) => new Date(iso);

test('primeira visita', () => {
	const { log, info } = registerVisit(null, at('2026-12-29T10:00:00Z'));
	assert.equal(log.count, 1);
	assert.deepEqual(info, { visit_number: 1, returning: false, days_since_last_visit: null, first_visit_date: '2026-12-29', new_visit: true });
});

test('páginas seguidas são a mesma visita; 30 min parado abre outra', () => {
	const first = registerVisit(null, at('2026-12-29T10:00:00Z')).log;
	const same = registerVisit(first, at('2026-12-29T10:20:00Z'));
	assert.equal(same.info.visit_number, 1);
	assert.equal(same.info.new_visit, false);
	// Continua a mesma visita contando do último clique, não da primeira página.
	const still = registerVisit(same.log, at('2026-12-29T10:45:00Z'));
	assert.equal(still.info.visit_number, 1);
	const next = registerVisit(still.log, at('2026-12-29T11:16:00Z'));
	assert.equal(next.info.visit_number, 2);
	assert.equal(next.info.returning, true);
	assert.equal(next.info.days_since_last_visit, 0);
});

test('volta dias depois', () => {
	const log = { first: '2026-12-20T10:00:00.000Z', last: '2026-12-25T10:00:00.000Z', count: 3 };
	const { info } = registerVisit(log, at('2026-12-29T12:00:00Z'));
	assert.deepEqual(info, { visit_number: 4, returning: true, days_since_last_visit: 4, first_visit_date: '2026-12-20', new_visit: true });
});

test('dado estragado recomeça', () => {
	assert.equal(registerVisit({ first: 'x', last: 'y', count: 2 }, at('2026-12-29T10:00:00Z')).info.visit_number, 1);
});
