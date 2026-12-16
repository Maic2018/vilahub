import { getEvent } from '$api/api/portal/(services)/events';
import { WHOLE_CITY_SLUG } from '$lib/utils/portal/areas';
import { calendarFileName, eventCalendarFile } from '$lib/utils/portal/calendar';
import { muralPath } from '$lib/utils/portal/seo';
import type { RequestHandler } from './$types';

// "Salvar na agenda": o celular abre o .ics direto no app de agenda (inline para o iPhone mostrar a prévia).
export const GET: RequestHandler = async ({ params, url }) => {
	const event = await getEvent(params.id);
	const pageUrl = new URL(muralPath(event.area?.slug ?? WHOLE_CITY_SLUG), url.origin).href;
	return new Response(eventCalendarFile(event, pageUrl), {
		headers: {
			'content-type': 'text/calendar; charset=utf-8',
			'content-disposition': `inline; filename="${calendarFileName(event.title)}"`,
			'cache-control': 'public, max-age=300'
		}
	});
};
