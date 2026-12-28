import type { CommunityEvent } from '$lib/types/portal/events';
import type { Place } from '$lib/types/portal/places';
import { eventLongDate } from './events.ts';
import { CATEGORIES } from './places.ts';

/**
 * Link do botão Compartilhar com UTM: quem abre pelo WhatsApp chega sem "de onde veio" (o app não passa
 * referrer), e assim o PostHog sabe que a visita veio de um compartilhamento e de quê (lugar ou evento).
 * A página tem link canônico, então o Google ignora os parâmetros.
 */
export function shareLink(url: string, content: 'place' | 'event') {
	const link = new URL(url);
	link.searchParams.set('utm_source', 'compartilhar');
	link.searchParams.set('utm_medium', 'social');
	link.searchParams.set('utm_content', content === 'place' ? 'lugar' : 'evento');
	return link.toString();
}

const SUMMARY_MAX_LENGTH = 200;
const TYPE_MAX_LENGTH = 40;

/** Corta no fim de uma palavra e põe "…" (a mensagem fica curta no WhatsApp; o resto está no link). */
function summarize(text: string, max = SUMMARY_MAX_LENGTH) {
	const flat = text.replace(/\s+/g, ' ').trim();
	if (flat.length <= max) return flat;
	return `${flat.slice(0, max).replace(/\s+\S*$/, '').replace(/[,;:.\s]+$/, '')}…`;
}

/**
 * Mensagem para mandar o evento no WhatsApp/Telegram: título em negrito (*...* vira negrito no WhatsApp),
 * quando, onde, um resumo e o link da página do evento.
 *
 * 🎉 *Visita do Papai Noel ao Mercado Central*
 *
 * 🗓️ Quarta-feira, 16 de dezembro, às 10h
 * 📍 Mercado Central, Avenida Augusto de Lima, 744 (Centro)
 *
 * Papai Noel visita o Mercado Central…
 *
 * 👉 Detalhes e salvar na agenda:
 * https://www.mundalera.com.br/evento/...
 */
// Do local e da área só o nome importa: o balão do mapa (que não tem o evento inteiro) também usa.
type ShareableEvent = Pick<CommunityEvent, 'title' | 'description' | 'startsAt' | 'location'> & { place: { name: string } | null; area: { name: string } | null };

export function eventShareText(event: ShareableEvent, url: string) {
	const date = eventLongDate(event.startsAt, { year: false });
	const place = [event.place?.name, event.location].filter(Boolean).join(', ');
	const where = [place, event.area && (place ? `(${event.area.name})` : event.area.name)].filter(Boolean).join(' ');
	return [
		`🎉 *${event.title.trim()}*`,
		'',
		`🗓️ ${date.charAt(0).toUpperCase()}${date.slice(1)}`,
		...(where ? [`📍 ${where}`] : []),
		...(event.description ? ['', summarize(event.description)] : []),
		'',
		'👉 Detalhes e salvar na agenda:',
		url
	].join('\n');
}

/**
 * Mensagem para mandar um lugar:
 *
 * 📍 *Amadeus*
 * 🍽️ Bares e restaurantes
 *
 * 🏠 Rua Alagoas, 699 · Savassi, Belo Horizonte
 * 📞 (31) 3333-4444
 *
 * Restaurante italiano…
 *
 * 👉 Ver no mapa e como chegar:
 * https://www.mundalera.com.br/lugar/...
 */
export function placeShareText(place: Pick<Place, 'name' | 'category' | 'description' | 'address' | 'phone' | 'whatsapp' | 'community' | 'neighborhood'>, url: string) {
	const category = CATEGORIES[place.category];
	// Muitos pontos (vindos do OSM) têm só o tipo como descrição ("Restaurante"): vira a linha da categoria, mais específica.
	const description = place.description?.trim() ?? '';
	const typeOnly = description.length > 0 && description.length <= TYPE_MAX_LENGTH && !/[.!?\n]/.test(description);
	const area = place.community ?? place.neighborhood;
	const address = [place.address, [area, 'Belo Horizonte'].filter(Boolean).join(', ')].filter(Boolean).join(' · ');
	const phone = place.phone ?? place.whatsapp;
	return [
		`📍 *${place.name.trim()}*`,
		`${category.emoji} ${typeOnly ? description : category.label}`,
		'',
		`🏠 ${address}`,
		...(phone ? [`📞 ${phone}`] : []),
		...(description && !typeOnly ? ['', summarize(description)] : []),
		'',
		'👉 Ver no mapa e como chegar:',
		url
	].join('\n');
}

/** Link do WhatsApp com a mensagem já escrita (no celular abre o app; no computador, o WhatsApp Web). */
export const whatsappShareUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;
