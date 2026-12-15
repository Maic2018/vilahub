import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boundaryRings, categoryFromTags, matchManualPlaces, possibleDuplicates, removeDuplicates, toPlace, type OsmElement } from './osm-tags.ts';

test('classifica as tags do OSM nas categorias do portal', () => {
	assert.equal(categoryFromTags({ amenity: 'place_of_worship', religion: 'christian' }), 'religion');
	assert.equal(categoryFromTags({ healthcare: 'clinic' }), 'health');
	assert.equal(categoryFromTags({ office: 'government' }), 'public');
	assert.equal(categoryFromTags({ amenity: 'fuel', shop: 'convenience' }), 'service');
	assert.equal(categoryFromTags({ leisure: 'park' }), 'recreation');
	assert.equal(categoryFromTags({ shop: 'bakery' }), 'store');
	assert.equal(categoryFromTags({ amenity: 'bench' }), null);
});

test('converte elemento do OSM em ponto e aplica a curadoria', () => {
	const park = toPlace({
		type: 'way',
		id: 111592818,
		center: { lat: -19.96, lon: -43.99 },
		tags: { name: 'Parque Jacques Cousteau', leisure: 'park', 'addr:street': 'Rua Augusto José dos Santos', 'addr:housenumber': '366' }
	});
	assert.equal(park?.category, 'tourism');
	assert.equal(park?.address, 'Rua Augusto José dos Santos, 366');

	const clinic = toPlace({ type: 'node', id: 1, lat: 0, lon: 0, tags: { name: 'Centro de Saúde', healthcare: 'clinic', phone: '+55 31 1111-1111;+55 31 2222-2222' } });
	assert.equal(clinic?.phone, '+55 31 1111-1111');
	assert.equal(clinic?.description, 'Posto de saúde / clínica');

	assert.equal(toPlace({ type: 'node', id: 2, lat: 0, lon: 0, tags: { shop: 'bakery' } }), null);
});

test('junta o mesmo lugar marcado duas vezes, mas mantém homônimos distantes', () => {
	const base = { category: 'religion' as const, description: null, address: null, phone: null, whatsapp: null };
	const places = removeDuplicates([
		{ ...base, osmId: 'node/1', name: 'Assembleia de Deus', latitude: -19.96, longitude: -43.99 },
		{ ...base, osmId: 'way/1', name: 'Assembléia de Deus', latitude: -19.9601, longitude: -43.9901 },
		{ ...base, osmId: 'node/2', name: 'Assembleia de Deus', latitude: -19.95, longitude: -43.99 }
	]);
	assert.deepEqual(
		places.map((place) => place.osmId),
		['node/1', 'node/2']
	);
});

test('cadastro manual que aparece no OSM passa a usar o ponto do OSM', () => {
	const fromOsm = (osmId: string, name: string, latitude: number) => ({
		osmId, name, category: 'store' as const, description: null, address: null, phone: null, whatsapp: null, latitude, longitude: -43.99
	});
	const imported = [fromOsm('node/1', 'Padaria Pão Bom', -19.96), fromOsm('node/2', 'Mercado Sol', -19.97)];
	const manual = [
		{ id: 'a', name: 'padaria pao bom!', category: 'store', latitude: -19.9603, longitude: -43.99 }, // ~33 m, sem acento/pontuação
		{ id: 'b', name: 'Mercado Sol', category: 'store', latitude: -19.98, longitude: -43.99 }, // mesmo nome, ~1 km: outro lugar
		{ id: 'c', name: 'Sol Mercadinho', category: 'store', latitude: -19.9701, longitude: -43.99 } // nome diferente, colado
	];
	assert.deepEqual([...matchManualPlaces(imported, manual)], [['node/1', 'a']]);
	assert.deepEqual(possibleDuplicates(imported, manual.slice(1)), [{ manual: 'Sol Mercadinho', osm: 'Mercado Sol' }]);
});

test('junta os trechos do contorno do bairro num anel fechado', () => {
	const a = { lat: 0, lon: 0 }, b = { lat: 0, lon: 1 }, c = { lat: 1, lon: 1 }, d = { lat: 1, lon: 0 };
	const relation: OsmElement = {
		type: 'relation',
		id: 1,
		members: [
			{ type: 'way', role: 'outer', geometry: [a, b] },
			{ type: 'way', role: 'outer', geometry: [d, c] }, // invertido e fora de ordem
			{ type: 'way', role: 'outer', geometry: [b, c] },
			{ type: 'way', role: 'outer', geometry: [d, a] },
			{ type: 'way', role: 'inner', geometry: [a, c] } // buraco: ignorado
		]
	};
	assert.deepEqual(boundaryRings(relation), [[[0, 0], [0, 1], [1, 1], [1, 0], [0, 0]]]);
});
