import assert from 'node:assert/strict';
import { test } from 'node:test';
import { areasContaining, baseName, buildAreas, cityStreetRows, simplifyRing, streetFinder, unionRings } from './osm-areas.ts';
import type { OsmElement } from './osm-tags.ts';

// Quadrado [sul, oeste] até [sul+1, oeste+1], como relação do OSM (um trecho "outer" fechado).
const square = (id: number, south: number, west: number, tags: Record<string, string>): OsmElement => ({
	type: 'relation',
	id,
	tags,
	members: [
		{
			type: 'way',
			role: 'outer',
			geometry: [
				{ lat: south, lon: west },
				{ lat: south, lon: west + 1 },
				{ lat: south + 1, lon: west + 1 },
				{ lat: south + 1, lon: west },
				{ lat: south, lon: west }
			]
		}
	]
});

test('nome-base ignora acento, pontuação e seção', () => {
	assert.equal(baseName('Vila São Jorge 2ª Seção'), 'vila sao jorge');
	assert.equal(baseName('Vila Nossa Senhora de Fátima'), 'vila nossa senhora de fatima');
});

test('une áreas vizinhas tirando a divisa interna', () => {
	const left: [number, number][] = [[0, 0], [0, 1], [1, 1], [1, 0], [0, 0]];
	const right: [number, number][] = [[0, 1], [0, 2], [1, 2], [1, 1], [0, 1]];
	const [ring, ...others] = unionRings([left, right]);
	assert.equal(others.length, 0);
	assert.equal(ring.length, 7, '6 vértices do retângulo 1x2 + fechamento');
	assert.deepEqual(ring[0], ring[ring.length - 1]);
	assert.equal(unionRings([left, [[5, 5], [5, 6], [6, 6], [6, 5], [5, 5]]]).length, 2, 'separadas continuam separadas');
});

test('simplifica vértices quase em linha reta', () => {
	const ring: [number, number][] = [[0, 0], [0, 0.5], [0.000001, 1], [1, 1], [1, 0], [0, 0]];
	assert.deepEqual(simplifyRing(ring, 0.0001), [[0, 0], [0.000001, 1], [1, 1], [1, 0], [0, 0]]);
});

test('separa bairros, comunidades e monta o aglomerado', () => {
	const elements: OsmElement[] = [
		square(1, 0, 0, { name: 'Regional Sul', admin_level: '9', boundary: 'administrative' }),
		square(2, 0, 0, { name: 'Serra', admin_level: '10' }),
		square(3, 0, 1, { name: 'Vila Marçola', admin_level: '10' }),
		square(4, 0, 2, { name: 'Vila Fátima', admin_level: '10' }),
		square(5, 9, 9, { name: 'Vila Paris', admin_level: '10' }), // "Vila" no nome mas é bairro formal
		{ ...square(6, 0, 1, { name: 'Vila Marçola', landuse: 'residential', residential: 'irregular_settlement' }), type: 'way', geometry: [] },
		square(7, 0, 2, { name: 'Vila Fátima', landuse: 'residential', residential: 'informal' }),
		square(8, 5, 5, { name: 'Vila Nova Esperança', landuse: 'residential', residential: 'informal' }) // sem bairro com o nome
	];
	const { areas, missing } = buildAreas(elements, { 'Aglomerado da Serra': ['Vila Marçola', 'Vila Fátima', 'Vila Inexistente'] }, []);
	const kindOf = Object.fromEntries(areas.map((area) => [area.name, area.kind]));
	assert.deepEqual(kindOf, {
		'Aglomerado da Serra': 'aglomerado',
		Serra: 'bairro',
		'Vila Fátima': 'comunidade',
		'Vila Marçola': 'comunidade',
		'Vila Nova Esperança': 'comunidade',
		'Vila Paris': 'bairro'
	});
	assert.deepEqual(missing, ['Aglomerado da Serra: Vila Inexistente']);
	const aglomerado = areas.find((area) => area.kind === 'aglomerado')!;
	assert.equal(aglomerado.rings.length, 1, 'as duas vilas viram um contorno só');
	assert.deepEqual([aglomerado.west, aglomerado.east], [1, 3]);
	assert.equal(aglomerado.slug, 'aglomerado-da-serra');
	assert.equal(areas.find((area) => area.name === 'Serra')!.regional, 'Regional Sul');
	assert.deepEqual(areasContaining([0.5, 1.5], areas).map((index) => areas[index].name).sort(), ['Aglomerado da Serra', 'Vila Marçola']);
});

test('ruas: áreas pelo meio de cada trecho e rua da maioria dos trechos', () => {
	const { areas } = buildAreas([square(1, 0, 0, { name: 'Serra', admin_level: '10' })], {}, []);
	const way = (id: number, name: string, minlat: number, minlon: number): OsmElement => ({
		type: 'way',
		id,
		tags: { name },
		bounds: { minlat, minlon, maxlat: minlat + 0.001, maxlon: minlon + 0.001 }
	});
	const [inside, outside] = cityStreetRows([way(1, 'Rua A', 0.5, 0.5), way(2, 'Rua A', 0.6, 0.6), way(3, 'Rua B', 5, 5)], areas);
	assert.equal(inside.neighborhood, 'Serra');
	assert.deepEqual(inside.areaIndexes, [0]);
	assert.equal(outside.neighborhood, null);

	const findStreet = streetFinder([way(1, 'Rua Longa', 0, 0), { ...way(2, 'Rua Curta', 0.0005, 0.0005), bounds: { minlat: 0.0005, minlon: 0.0005, maxlat: 0.0005, maxlon: 0.0008 } }]);
	assert.equal(findStreet(0.0006, 0.0006), 'Rua Curta', 'a menor caixa ganha');
	assert.equal(findStreet(0.0009, 0.0002), 'Rua Longa');
	assert.equal(findStreet(1, 1), null);
});
