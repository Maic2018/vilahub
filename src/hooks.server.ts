import { redirect, type Handle } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { env as publicEnv } from '$env/dynamic/public';

const INGEST_PREFIX = '/ingest';

// Um endereço só para o Google: mundalera.com.br sem www, hubcity.com.br,
// mundarela/mundarella e vilahub.fly.dev redirecionam para
// CANONICAL_HOST (www.mundalera.com.br).
// Sem a variável (desenvolvimento), não faz nada.
export const handle: Handle = async ({ event, resolve }) => {
	// Eventos do PostHog passam pelo próprio site: bloqueador de anúncio não corta (ver src/lib/analytics/posthog.ts).
	if (event.url.pathname.startsWith(`${INGEST_PREFIX}/`)) return proxyPostHog(event.request, event.url);

	const canonicalHost = env.CANONICAL_HOST;
	if (canonicalHost && event.url.host !== canonicalHost) {
		redirect(301, `https://${canonicalHost}${event.url.pathname}${event.url.search}`);
	}
	return resolve(event);
};

// /ingest/static/... -> arquivos do PostHog (us-assets.i.posthog.com); o resto -> API (us.i.posthog.com).
async function proxyPostHog(request: Request, url: URL) {
	if (!publicEnv.PUBLIC_POSTHOG_KEY) return new Response(null, { status: 404 });
	const apiHost = new URL(publicEnv.PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com');
	const path = url.pathname.slice(INGEST_PREFIX.length);
	const target = new URL(path + url.search, apiHost);
	if (path.startsWith('/static/')) target.hostname = apiHost.hostname.replace('.i.posthog.com', '-assets.i.posthog.com');

	const headers = new Headers(request.headers);
	headers.set('host', target.hostname);
	headers.delete('cookie');
	// O IP da pessoa não vai para o PostHog (ele só vê o do servidor).
	for (const header of ['x-forwarded-for', 'x-real-ip', 'forwarded', 'fly-client-ip', 'cf-connecting-ip', 'true-client-ip']) headers.delete(header);
	headers.delete('accept-encoding');
	const response = await fetch(target, {
		method: request.method,
		headers,
		body: request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.arrayBuffer()
	});
	// O fetch do Node já descompacta o corpo: os cabeçalhos de compressão não valem mais.
	const responseHeaders = new Headers(response.headers);
	responseHeaders.delete('content-encoding');
	responseHeaders.delete('content-length');
	return new Response(response.body, { status: response.status, headers: responseHeaders });
}
