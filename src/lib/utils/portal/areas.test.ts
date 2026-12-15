import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inArea, isAreaKind } from './areas.ts';

test('artigo certo antes do nome da área', () => {
	assert.equal(inArea('Betânia'), 'no Betânia');
	assert.equal(inArea('Vila Estrela'), 'na Vila Estrela');
	assert.equal(inArea('Aglomerado da Serra'), 'no Aglomerado da Serra');
	assert.equal(inArea('Pedreira Prado Lopes'), 'na Pedreira Prado Lopes');
});

test('só aceita os tipos de área conhecidos', () => {
	assert.equal(isAreaKind('comunidade'), true);
	assert.equal(isAreaKind('constructor'), false);
});
