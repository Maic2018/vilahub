import type { RequestHandler } from './$types';

// Dinâmico só para o endereço do sitemap usar o domínio onde o site está publicado.
export const GET: RequestHandler = ({ url }) =>
	new Response(`User-agent: *\nDisallow: /api/\n\nSitemap: ${url.origin}/sitemap.xml\n`, {
		headers: { 'content-type': 'text/plain; charset=utf-8' }
	});
