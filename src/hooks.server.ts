import { redirect, type Handle } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';

// Um endereço só para o Google: mundarela.com.br sem www, hubcity.com.br, mundarella e vilahub.fly.dev redirecionam
// para CANONICAL_HOST (www.mundarela.com.br).
// Sem a variável (desenvolvimento), não faz nada.
export const handle: Handle = async ({ event, resolve }) => {
	const canonicalHost = env.CANONICAL_HOST;
	if (canonicalHost && event.url.host !== canonicalHost) {
		redirect(301, `https://${canonicalHost}${event.url.pathname}${event.url.search}`);
	}
	return resolve(event);
};
