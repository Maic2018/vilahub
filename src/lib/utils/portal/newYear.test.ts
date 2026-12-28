import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newYearWindow } from './newYear.ts';

test('página do Réveillon mostra o próximo Réveillon, até o Dia de Reis', () => {
	assert.deepEqual(newYearWindow(new Date('2026-12-28T12:00:00-03:00')), { year: 2027, from: '2026-12-28', to: '2027-01-06' });
	assert.equal(newYearWindow(new Date('2027-01-03T12:00:00-03:00')).year, 2027, 'começo de janeiro: o que acabou de passar');
	assert.equal(newYearWindow(new Date('2027-03-10T12:00:00-03:00')).year, 2028);
	assert.equal(newYearWindow(new Date('2026-12-31T23:30:00-03:00')).to, '2027-01-06', 'fuso de BH');
});
