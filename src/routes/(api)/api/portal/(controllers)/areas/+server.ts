import { json } from '@sveltejs/kit';
import { listAreaOutlines, listAreas } from '$api/api/portal/(services)/areas';
import type { RequestHandler } from './$types';

// ?outlines=1: com os contornos (mapa da cidade toda). Sem: nomes e quantidade de pontos.
// Só mudam quando o import:osm roda; uma hora de cache no navegador poupa ~0,5 MB por visita.
export const GET: RequestHandler = async ({ url, setHeaders }) => {
	setHeaders({ 'cache-control': 'public, max-age=3600' });
	return json(url.searchParams.has('outlines') ? await listAreaOutlines() : await listAreas());
};
