import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Place } from '$lib/types/portal/places';
import { formatPlaceChangeEmail, formatPlaceSuggestionEmail, isOnStreet, matchesSearch, placeFormValues, streetAt, validatePlaceSuggestion, groupSameSpot } from './places.ts';

const bikeShop: Place = {
	id: '1',
	name: 'Bicicletaria do Bairro',
	category: 'service',
	description: 'Conserto e revisão de bicicletas.',
	address: null,
	phone: null,
	whatsapp: null,
	latitude: 0,
	longitude: 0,
	neighborhood: null,
	community: null,
	areaSlug: null
};

test('encontra pelo nome da empresa, sem diferenciar maiúsculas', () => {
	assert.ok(matchesSearch(bikeShop, 'BICICLETARIA'));
});

test('encontra pelo serviço na descrição, com ou sem acento', () => {
	assert.ok(matchesSearch(bikeShop, 'revisao'));
	assert.ok(matchesSearch(bikeShop, 'Revisão'));
});

test('busca vazia mostra tudo e termo sem relação não encontra', () => {
	assert.ok(matchesSearch(bikeShop, '   '));
	assert.equal(matchesSearch(bikeShop, 'padaria'), false);
	assert.ok(matchesSearch({ ...bikeShop, address: 'Rua Santa Cecília, 20' }, 'santa cecilia'), 'também busca no endereço');
	assert.equal(matchesSearch({ ...bikeShop, description: null }, 'conserto'), false);
});

test('filtra por rua ignorando o número', () => {
	const onUrsula = { ...bikeShop, address: 'Rua Úrsula Paulino, 10' };
	assert.ok(isOnStreet(onUrsula, 'Rua Úrsula Paulino'));
	assert.ok(isOnStreet(onUrsula, ''), 'sem rua escolhida mostra tudo');
	assert.ok(isOnStreet(onUrsula, 'ursula'), 'parte do nome, sem acento');
	assert.equal(isOnStreet(onUrsula, '10'), false, 'o número não conta como rua');
	assert.equal(isOnStreet(onUrsula, 'Rua Santa Cecília'), false);
	assert.equal(isOnStreet(bikeShop, 'Rua Úrsula Paulino'), false);
});

test('valida a sugestão de ponto e monta o email', () => {
	const suggestion = { name: ' Padaria Pão Bom ', category: 'store', neighborhood: 'Betânia', street: 'Rua Úrsula Paulino', detail: '45' };
	const valid = validatePlaceSuggestion(suggestion);
	assert.ok('data' in valid);
	assert.equal(valid.data.name, 'Padaria Pão Bom');

	assert.ok('error' in validatePlaceSuggestion({ ...suggestion, category: 'toString' }), 'só categorias do mapa');
	assert.ok('error' in validatePlaceSuggestion({ ...suggestion, neighborhood: ' ' }), 'bairro é obrigatório');
	assert.ok('data' in validatePlaceSuggestion({ ...suggestion, neighborhood: 'Savassi' }), 'qualquer bairro da cidade');
	assert.ok('error' in validatePlaceSuggestion(null));

	const email = formatPlaceSuggestionEmail(valid.data);
	assert.equal(email.subject, '[Mundalera] Sugestão de ponto: Padaria Pão Bom');
	assert.match(email.text, /address = Rua Úrsula Paulino, 45/);
	assert.match(email.text, /google\.com\/maps\/search\/\?api=1&query=Rua%20%C3%9Arsula%20Paulino%2C%2045%2C%20Bet%C3%A2nia%2C%20Belo%20Horizonte%20-%20MG/);
});

test('rua é obrigatória, número não: sem número o pino vai no meio da rua', () => {
	const homeBusiness = { name: 'Bolos da Ana', category: 'food', neighborhood: 'Betânia', street: 'Rua Meca', phone: '31999990000' };
	assert.ok('error' in validatePlaceSuggestion({ ...homeBusiness, street: ' ' }), 'sem rua e sem local marcado');
	const markedOnMap = validatePlaceSuggestion({ ...homeBusiness, street: '', location: { latitude: -19.96, longitude: -43.99 } });
	assert.ok('data' in markedOnMap, 'local marcado no mapa dispensa a rua');

	const valid = validatePlaceSuggestion(homeBusiness);
	assert.ok('data' in valid);
	const { text } = formatPlaceSuggestionEmail(valid.data, { latitude: -19.9601234, longitude: -43.9905678 });
	assert.match(text, /Endereço: Rua Meca \(sem número/);
	assert.match(text, /latitude = -19\.960123\nlongitude = -43\.990568\n\(meio da rua/);
});

test('local marcado no mapa vai com as coordenadas no email', () => {
	const base = { name: 'Bazar', category: 'store', neighborhood: 'Betânia', street: 'Rua Meca' };
	const valid = validatePlaceSuggestion({ ...base, location: { latitude: -19.9586, longitude: -43.9911 } });
	assert.ok('data' in valid);
	const { text } = formatPlaceSuggestionEmail(valid.data);
	assert.match(text, /latitude = -19\.9586\nlongitude = -43\.9911/);
	assert.match(text, /query=-19\.9586,-43\.9911$/);

	assert.ok('error' in validatePlaceSuggestion({ ...base, location: { latitude: '-19', longitude: -43 } }));
	assert.ok('error' in validatePlaceSuggestion({ ...base, location: { latitude: 91, longitude: -43 } }));
	assert.ok('error' in validatePlaceSuggestion({ ...base, location: 'aqui' }));
});

test('acha a rua do ponto marcado pela menor caixa que o contém', () => {
	const avenue = { name: 'Avenida Longa', neighborhood: 'Betânia', south: -19.97, west: -44.0, north: -19.95, east: -43.98 };
	const street = { name: 'Rua Curta', neighborhood: 'Betânia', south: -19.9601, west: -43.992, north: -19.96, east: -43.99 };
	assert.equal(streetAt([avenue, street], { latitude: -19.9602, longitude: -43.991 })?.name, 'Rua Curta', 'folga cobre a calçada');
	assert.equal(streetAt([avenue, street], { latitude: -19.955, longitude: -43.985 })?.name, 'Avenida Longa');
	assert.equal(streetAt([avenue, street], { latitude: -19.9, longitude: -43.9 }), null);
});

test('sugestão de alteração lista só o que mudou', () => {
	const bakery = { ...bikeShop, id: 'p1', name: 'Padaria Sol', category: 'store' as const, address: 'Rua Meca, 45', phone: '3133334444' };
	const unchanged = { ...placeFormValues(bakery), neighborhood: 'Betânia', detail: '45', description: null, location: null };
	assert.equal(formatPlaceChangeEmail(bakery, { ...unchanged, description: bakery.description }, false), null, 'nada mudou');

	const email = formatPlaceChangeEmail(bakery, { ...unchanged, description: bakery.description, name: 'Padaria Sol Nascente', detail: '47' }, false);
	assert.ok(email);
	assert.match(email.text, /id = p1/);
	assert.match(email.text, /- Nome: Padaria Sol → Padaria Sol Nascente/);
	assert.match(email.text, /- Número\/complemento: 45 → 47/);
	assert.doesNotMatch(email.text, /- Rua:/);

	const closed = formatPlaceChangeEmail(bakery, { ...unchanged, description: bakery.description }, true);
	assert.match(closed?.text ?? '', /fechou ou não existe mais/);
});

test('junta no mesmo ícone só os lugares do mesmo prédio ou do mesmo ponto', () => {
	const at = (address: string | null, latitude: number, longitude: number, id: string) => ({ id, address, latitude, longitude });
	const groups = groupSameSpot([
		at('Rua da Bahia, 1172', -19.92, -43.94, 'bar'),
		at('Rua da Bahia, 1172', -19.92008, -43.94, 'chopp'), // ~9 m: mesmo prédio
		at('Rua Ophil Ribeiro', -19.9659, -43.983, 'gas'),
		at('Rua Ophil Ribeiro', -19.9661, -43.9827, 'eletrica'), // sem número: não junta
		at('Avenida Carlos Luz, 3001', -19.87, -43.97, 'mercado'),
		at('Avenida Carlos Luz, 3001', -19.872, -43.97, 'restaurante'), // ~220 m: número errado no OSM
		at(null, -19.95, -43.99, 'pizza'),
		at('Rua X, 5', -19.95002, -43.99, 'pizzaria') // ~2 m: mesmo ponto, mesmo sem endereço igual
	]);
	assert.deepEqual(
		groups.map((group) => group.map((place) => place.id)),
		[['bar', 'chopp'], ['gas'], ['eletrica'], ['mercado'], ['restaurante'], ['pizza', 'pizzaria']]
	);
});
