<script lang="ts">
	import Art from '$lib/illustrations/Art.svelte';
	import { fly } from 'svelte/transition';
	import type { Place } from '$lib/types/portal/places';
	import { CATEGORIES, directionsLink, whatsappLink } from '$lib/utils/portal/places';
	import { placePath } from '$lib/utils/portal/seo';
	import { placeShareText, shareLink } from '$lib/utils/portal/share';
	import ShareButton from './ShareButton.svelte';
	import { trackAttributes } from '$lib/analytics/posthog';

	interface Props {
		place: Place;
		onclose: (method: 'button' | 'drag') => void;
		onsuggestedit: (place: Place) => void;
	}

	let { place, onclose, onsuggestedit }: Props = $props();

	// Arrastar pela alça: para baixo fecha, para cima abre mais (como no Google Maps).
	const CLOSE_DRAG_PX = 80;
	const EXPAND_DRAG_PX = 40;
	let expanded = $state(false);
	let dragStart = $state<number | null>(null);
	let dragOffset = $state(0);

	function startDrag(event: PointerEvent) {
		dragStart = event.clientY;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}

	function moveDrag(event: PointerEvent) {
		if (dragStart === null) return;
		// Só acompanha o dedo para baixo; para cima, quem cresce é o painel.
		dragOffset = Math.max(0, event.clientY - dragStart);
	}

	function endDrag(event: PointerEvent) {
		if (dragStart === null) return;
		const moved = event.clientY - dragStart;
		dragStart = null;
		dragOffset = 0;
		if (moved > CLOSE_DRAG_PX) onclose('drag');
		else if (moved < -EXPAND_DRAG_PX) expanded = true;
		else if (Math.abs(moved) < 6) expanded = !expanded; // toque na alça
	}

	const category = $derived(CATEGORIES[place.category]);
	const phoneDigits = $derived(place.phone?.replace(/[^\d+]/g, '') ?? '');
	const where = $derived([place.community, place.neighborhood].filter(Boolean).join(' · '));
	const contact = (channel: 'whatsapp' | 'phone' | 'directions') =>
		trackAttributes('place_contact_clicked', { place_id: place.id, place_name: place.name, category: place.category, channel, surface: 'map_sheet' });
</script>

<section
	aria-label={place.name}
	transition:fly={{ y: 300, duration: 220 }}
	style:transform={dragOffset ? `translateY(${dragOffset}px)` : undefined}
	class={[
		'absolute inset-x-0 bottom-0 z-[1050] flex flex-col rounded-t-3xl bg-white shadow-[0_-8px_30px_rgb(30_18_64/0.18)] sm:hidden',
		expanded ? 'max-h-[80%]' : 'max-h-[42%]',
		dragStart === null && 'transition-[max-height] duration-200'
	]}
>
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div
		class="flex shrink-0 cursor-grab touch-none justify-center pt-2.5 pb-1.5"
		onpointerdown={startDrag}
		onpointermove={moveDrag}
		onpointerup={endDrag}
		onpointercancel={endDrag}
	>
		<span class="h-1.5 w-10 rounded-full bg-gray-300"></span>
	</div>

	<div class="min-h-0 overflow-y-auto px-5 pb-5">
		<div class="flex items-start justify-between gap-3">
			<div class="min-w-0">
				<p class="text-xs font-semibold" style:color={category.color}>{category.emoji} {category.label}</p>
				<h2 class="mt-0.5 text-xl leading-tight font-bold text-gray-900">{place.name}</h2>
				{#if where}<p class="mt-0.5 text-sm text-gray-500">{where}</p>{/if}
			</div>
			<button type="button" onclick={() => onclose('button')} aria-label="Fechar" class="-mr-2 rounded-full p-2 text-xl leading-none text-gray-400 hover:bg-gray-100">×</button>
		</div>

		<div class="mt-3 flex gap-2 overflow-x-auto pb-1">
			{#if place.whatsapp}
				<a href={whatsappLink(place.whatsapp)} target="_blank" rel="noopener" {...contact('whatsapp')} class="action bg-[#25d366] text-white"><Art emoji="💬" /> WhatsApp</a>
			{/if}
			{#if phoneDigits}
				<a href="tel:{phoneDigits}" {...contact('phone')} class="action bg-indigo-600 text-white"><Art emoji="📞" /> Ligar</a>
			{/if}
			<a href={directionsLink(place)} target="_blank" rel="noopener" {...contact('directions')} class="action bg-gray-100 text-gray-800"><Art emoji="🧭" /> Como chegar</a>
			<ShareButton
				title={place.name}
				content={{ type: 'place', id: place.id }}
				text={placeShareText(place, shareLink(location.origin + placePath(place), 'place'))}
				class="rounded-full bg-magenta px-4 py-[0.55rem] text-sm font-bold whitespace-nowrap text-white"
			/>
			<a href={placePath(place)} class="action bg-gray-100 text-gray-800">Ver página</a>
		</div>

		{#if place.description}
			<p class="mt-3 text-sm whitespace-pre-line text-gray-700">{place.description}</p>
		{/if}
		{#if place.address}
			<p class="mt-2 text-sm text-gray-500"><Art emoji="📍" /> {place.address}</p>
		{/if}

		<button type="button" onclick={() => onsuggestedit(place)} class="mt-3 text-xs text-gray-500 underline hover:text-gray-800">
			Sugerir alteração
		</button>
	</div>
</section>

<style>
	.action {
		flex-shrink: 0;
		border-radius: 9999px;
		padding: 0.55rem 1rem;
		font-size: 0.875rem;
		font-weight: 700;
		white-space: nowrap;
	}
</style>
