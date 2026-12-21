import assert from 'node:assert/strict';
import { test } from 'node:test';
import { eventThemeMapPath, eventThemes, findEventTheme } from './eventThemes.ts';

const themes = (title: string, description: string | null = null) => eventThemes({ title, description });

test('corrida pelo título, inclusive em inglês e com "Corre"', () => {
	for (const title of ['Corrida Noel Run', 'Popeye Run', 'Meia Maratona de BH', 'Park Run BH 2027', 'Corre e Treino das Minas – 5 km', 'Quando Corre se Lambuza', 'Minas Trail - Treinão de Natal'])
		assert.ok(themes(title).includes('run'), title);
	for (const title of ['Walking tour gratuito da Belotur', 'Caminhada para Mulheres', 'Concurso de bolos', 'Scorre'])
		assert.ok(!themes(title).includes('run'), title);
	assert.ok(themes('Circuito do Fogo 2027', 'Corrida de rua com provas de 5 km e 10 km.').includes('run'));
});

test('Natal pelo título ou por frase forte da descrição', () => {
	for (const title of ['Natal Luz da Mineiridade', 'Cantata natalina', 'Mergulho do Papai Noel', 'Presépio vivo', 'Corrida do Bob Esponja • Especial de Natal'])
		assert.ok(themes(title).includes('christmas'), title);
	assert.ok(themes('Concerto do Coral', 'Concerto de Natal com o coral da cidade.').includes('christmas'));
	assert.deepEqual(themes('Exposição Elogio ao amor', 'Em cartaz até o Natal.'), []);
	assert.deepEqual(themes('Réveillon 2027'), []);
	assert.deepEqual(themes('Corrida do Bob Esponja • Especial de Natal'), ['run', 'christmas'], 'pode ter os dois');
});

test('link do mapa com o filtro do tema', () => {
	assert.equal(findEventTheme('corrida'), 'run');
	assert.equal(findEventTheme('natal'), 'christmas');
	assert.equal(findEventTheme('para-date'), null);
	assert.equal(eventThemeMapPath('christmas'), '/?filtro=natal');
});
