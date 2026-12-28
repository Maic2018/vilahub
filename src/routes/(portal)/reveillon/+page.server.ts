import { listEvents } from '$api/api/portal/(services)/events';
import { listPortalPlaces } from '$api/api/portal/(services)/places';
import { eventThemes } from '$lib/utils/portal/eventThemes';
import { newYearWindow } from '$lib/utils/portal/newYear';
import { isNewYearSpot } from '$lib/utils/portal/occasions';
import type { PageServerLoad } from './$types';

// /reveillon: para quem busca "réveillon BH" achar a lista. Eventos de Réveillon de hoje até o Dia de Reis
// (mesma regra do filtro 🥂 do mapa) e os lugares para ver a virada (mirantes, orla, rooftops).
export const load: PageServerLoad = async () => {
	const { year, from, to } = newYearWindow();
	const [events, places] = await Promise.all([listEvents(null, from, to), listPortalPlaces()]);
	return {
		year,
		events: events.filter((event) => eventThemes(event).includes('newYear')),
		spots: places.filter(isNewYearSpot).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
	};
};
