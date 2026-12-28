import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Place } from '$lib/types/portal/places';
import { areaPath, categoryAnchor, placeDescription, idPrefixFromSlug, jsonLdScript, placeJsonLd, placePath, sitemapPaths, sitemapXml, muralPath } from './seo.ts';

const bakery: Place = {
	id: '1a2b3c4d-0000-4000-8000-000000000000',
	name: 'Padaria Pão & Cia.',
	category: 'store',
	description: null,
	address: 'Rua Meca, 45',
	phone: '3133334444',
	whatsapp: null,
	latitude: -19.96,
	longitude: -43.99,
	neighborhood: 'Betânia',
	community: null,
	areaSlug: 'betania'
};

test('link do ponto tem o nome sem acento e o começo do id', () => {
	assert.equal(placePath(bakery), '/lugar/padaria-pao-cia-1a2b3c4d');
	assert.equal(idPrefixFromSlug('padaria-pao-cia-1a2b3c4d'), '1a2b3c4d');
	assert.equal(placePath({ ...bakery, name: '!!!' }), '/lugar/1a2b3c4d', 'nome só com símbolos');
});

test('página da área e âncora da categoria', () => {
	assert.equal(areaPath('vila-estrela'), '/lugares/vila-estrela');
	assert.equal(categoryAnchor('food'), 'bares-e-restaurantes');
});

test('dados estruturados do ponto e proteção contra fechar a tag script', () => {
	const data = placeJsonLd(bakery, 'https://exemplo.com/lugar/x');
	assert.equal(data['@type'], 'Store');
	assert.equal(data.address.streetAddress, 'Rua Meca, 45, Betânia');
	assert.equal(data.telephone, '3133334444');

	const script = jsonLdScript({ name: '</script><img src=x onerror=alert(1)>' });
	assert.equal(script.match(/<\/script>/g)?.length, 1, 'só o fechamento verdadeiro');
	assert.deepEqual(JSON.parse(script.slice(script.indexOf('>') + 1, script.lastIndexOf('<'))), { name: '</script><img src=x onerror=alert(1)>' });
});

test('sitemap lista páginas fixas, áreas com pontos e pontos', () => {
	const paths = sitemapPaths([bakery], ['betania'], ['vila-estrela'], ['/lugares/por-tipo/para-date'], [
		{ id: '9f8e7d6c-0000-4000-8000-000000000000', title: 'Feira de Natal!' }
	]);
	assert.deepEqual(paths, [
		'/',
		'/lugares',
		'/lugares/por-tipo',
		'/mural',
		'/reveillon',
		'/sobre',
		'/contato',
		'/lugares/betania',
		'/lugares/por-tipo/para-date',
		'/mural/vila-estrela',
		'/lugar/padaria-pao-cia-1a2b3c4d',
		'/evento/feira-de-natal-9f8e7d6c'
	]);
	assert.equal(muralPath('betania'), '/mural/betania');
	assert.equal(muralPath('bh'), '/mural', 'cidade toda fica no endereço curto');
	assert.match(sitemapXml('https://exemplo.com', ['/a?b&c']), /<loc>https:\/\/exemplo\.com\/a\?b&#38;c<\/loc>/);
});

test('descrição do lugar vira frases curtas', () => {
	assert.equal(
		placeDescription({ ...bakery, description: 'Pão quentinho.' }),
		'Padaria Pão & Cia.: comércio no Betânia, Belo Horizonte. Rua Meca, 45. Pão quentinho.'
	);
});

test('comunidade vem antes do bairro; sem área, só a cidade', () => {
	const inVila = { ...bakery, neighborhood: 'Santa Lúcia', community: 'Vila Estrela', description: null };
	assert.equal(placeDescription(inVila), 'Padaria Pão & Cia.: comércio na Vila Estrela, Belo Horizonte. Rua Meca, 45.');
	assert.equal(placeJsonLd(inVila, 'https://x').address.streetAddress, 'Rua Meca, 45, Vila Estrela, Santa Lúcia');

	const outside = { ...bakery, neighborhood: null, description: null };
	assert.equal(placeDescription(outside), 'Padaria Pão & Cia.: comércio em Belo Horizonte. Rua Meca, 45.');
	assert.equal(placeJsonLd(outside, 'https://x').address.streetAddress, 'Rua Meca, 45');
});
