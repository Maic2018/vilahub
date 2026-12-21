import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addressQueries, grow, inBox, isUnknownLocation, streetName, venueName } from './geocode.ts';

test('buscas do endereço completo ao mais curto, sempre com a cidade e sem parar no bairro', () => {
	assert.deepEqual(addressQueries('Cine Santa Tereza, Rua Estrela do Sul, 89, Santa Tereza, Belo Horizonte', 'Santa Tereza'), [
		'Cine Santa Tereza, Rua Estrela do Sul, 89, Santa Tereza, Belo Horizonte',
		'Rua Estrela do Sul, 89, Santa Tereza, Belo Horizonte'
	]);
	assert.deepEqual(addressQueries('Praça Raul Soares', null), ['Praça Raul Soares, Belo Horizonte']);
	assert.deepEqual(addressQueries('Praça Sete de Setembro (em frente ao Cine Theatro Brasil)', null), ['Praça Sete de Setembro, Belo Horizonte']);
	assert.deepEqual(addressQueries('Concentração a confirmar, Concórdia, Belo Horizonte', 'Concórdia'), []);
	assert.deepEqual(addressQueries(null, null), []);
});

test('local, rua e local desconhecido', () => {
	assert.equal(venueName('Cine Santa Tereza, Rua Estrela do Sul, 89'), 'Cine Santa Tereza');
	assert.equal(streetName('Cine Santa Tereza, Rua Estrela do Sul, 89'), 'Rua Estrela do Sul');
	assert.equal(streetName('Sesc Palladium, Av. Augusto de Lima, 420'), 'Avenida Augusto de Lima');
	assert.equal(streetName('Rua Ponta Porã 181'), 'Rua Ponta Porã');
	assert.equal(streetName('Praça Raul Soares'), 'Praça Raul Soares');
	assert.equal(streetName('Museu da Moda (Mumo)'), null);
	assert.ok(isUnknownLocation('Endereço a consultar com a AME-BH'));
	assert.ok(!isUnknownLocation('Praça da Liberdade'));
});

test('caixa do bairro com margem', () => {
	const box = { south: -19.95, west: -43.95, north: -19.94, east: -43.94 };
	assert.ok(inBox(box, -19.945, -43.945));
	assert.ok(!inBox(box, -19.935, -43.945));
	assert.ok(inBox(grow(box, 0.01), -19.935, -43.945));
});
