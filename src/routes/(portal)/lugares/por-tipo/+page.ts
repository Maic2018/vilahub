import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch }) => {
	const response = await fetch('/api/portal/places?types=1');
	if (!response.ok) error(502, 'Não foi possível carregar os tipos de lugar.');
	const counts: Record<string, number> = await response.json();
	return { counts };
};
