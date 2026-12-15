import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isInsideRings } from './geo.ts';

const square: [number, number][] = [[0, 0], [0, 2], [2, 2], [2, 0], [0, 0]];
const farSquare: [number, number][] = [[10, 10], [10, 12], [12, 12], [12, 10], [10, 10]];

test('sabe se o ponto está dentro do contorno do bairro', () => {
	assert.ok(isInsideRings([1, 1], [square]));
	assert.equal(isInsideRings([3, 1], [square]), false);
	assert.ok(isInsideRings([11, 11], [square, farSquare]), 'bairro em dois pedaços');
	assert.equal(isInsideRings([5, 5], [square, farSquare]), false);
});
