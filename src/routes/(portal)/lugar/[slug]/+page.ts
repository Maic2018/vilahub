import { error, redirect } from '@sveltejs/kit';
import type { Place } from '$lib/types/portal/places';
import { idPrefixFromSlug, placePath } from '$lib/utils/portal/seo';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
	const response = await fetch(`/api/portal/places/${encodeURIComponent(idPrefixFromSlug(params.slug))}`);
	if (response.status === 404) error(404, 'Lugar não encontrado.');
	if (!response.ok) error(502, 'Não foi possível carregar o lugar.');
	const { place, related }: { place: Place; related: Place[] } = await response.json();

	// Nome mudou: o link antigo continua funcionando e o Google atualiza para o novo.
	if (`/lugar/${params.slug}` !== placePath(place)) redirect(301, placePath(place));
	return { place, related };
};
