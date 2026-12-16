import { error, redirect } from '@sveltejs/kit';
import type { CommunityEvent } from '$lib/types/portal/events';
import { eventPath, idPrefixFromSlug } from '$lib/utils/portal/seo';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
	const response = await fetch(`/api/portal/events/${encodeURIComponent(idPrefixFromSlug(params.slug))}`);
	if (response.status === 404) error(404, 'Evento não encontrado.');
	if (!response.ok) error(502, 'Não foi possível carregar o evento.');
	const { event, related }: { event: CommunityEvent; related: CommunityEvent[] } = await response.json();

	// Título mudou: o link antigo continua funcionando e o Google atualiza para o novo.
	if (`/evento/${params.slug}` !== eventPath(event)) redirect(301, eventPath(event));
	return { event, related };
};
