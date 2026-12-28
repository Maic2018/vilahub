<script lang="ts">
	import Art from '$lib/illustrations/Art.svelte';
	import { page } from '$app/state';
	import { WHOLE_CITY_SLUG, inArea } from '$lib/utils/portal/areas';
	import { googleCalendarUrl } from '$lib/utils/portal/calendar';
	import { eventDateParts, eventLongDate, hasHappened } from '$lib/utils/portal/events';
	import { eventJsonLd, eventPath, jsonLdScript, muralPath, placePath } from '$lib/utils/portal/seo';
	import type { PageProps } from './$types';
	import BrandMark from '../../(components)/BrandMark.svelte';
	import PageMeta from '../../(components)/PageMeta.svelte';
	import ShareButton from '../../(components)/ShareButton.svelte';
	import { eventShareText, shareLink } from '$lib/utils/portal/share';
	import { trackAttributes } from '$lib/analytics/posthog';

	let { data }: PageProps = $props();

	const event = $derived(data.event);
	const url = $derived(page.url.origin + eventPath(event));
	const date = $derived(eventDateParts(event.startsAt));
	const longDate = $derived(eventLongDate(event.startsAt));
	const past = $derived(hasHappened(event.startsAt));
	const where = $derived(event.area ? inArea(event.area.name) : 'em Belo Horizonte');
	const muralHref = $derived(muralPath(event.area?.slug ?? WHOLE_CITY_SLUG));
	const placeLine = $derived([event.place?.name, event.location].filter(Boolean).join(', '));
	const summary = $derived(
		[`${event.title}: ${longDate}${placeLine ? `, ${placeLine}` : ''} ${where}, Belo Horizonte`, event.description]
			.filter(Boolean)
			.join('. ')
	);
</script>

<!-- Evento que já passou continua com página (links antigos), mas sem a marcação de evento para o Google. -->
<PageMeta
	title={`${event.title} · ${date.day} ${date.month} · ${event.area?.name ?? 'Belo Horizonte'}`}
	description={summary.length > 160 ? `${summary.slice(0, 157).trimEnd()}…` : summary}
	jsonLd={past ? undefined : jsonLdScript(eventJsonLd(event, url))}
/>

<main class="mx-auto min-h-dvh max-w-2xl space-y-6 bg-gray-50 p-4">
	<BrandMark />
	<nav class="flex items-center justify-between text-sm font-medium">
		<a href={muralHref} class="text-indigo-600 hover:underline">← Eventos {where}</a>
		<a href={event.area ? `/?area=${event.area.slug}` : '/'} class="text-indigo-600 hover:underline max-sm:app:hidden">Mapa</a>
	</nav>

	<article class={['overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-gray-200', past && 'opacity-70']}>
		<!-- O cartaz: a data grande e colorida, como no mural. -->
		<div class={['flex items-end gap-4 px-5 py-4 text-white', past ? 'bg-gray-400' : date.today ? 'bg-laranja' : 'bg-magenta']}>
			<span class="font-poster text-6xl leading-none">{date.day}</span>
			<span class="pb-1 leading-tight">
				<span class="block text-sm font-semibold">{date.today ? 'hoje' : date.weekday}</span>
				<span class="block text-lg font-bold">{date.month}</span>
			</span>
			<span class="ml-auto pb-1 text-lg font-bold">{past ? 'Já aconteceu' : (date.time ?? '')}</span>
		</div>

		<div class="space-y-4 p-5">
			<h1 class="font-poster text-3xl text-gray-900 sm:text-4xl">{event.title}</h1>

			<dl class="space-y-2 text-sm text-gray-700">
				<div class="flex gap-2">
					<dt aria-label="Quando"><Art emoji="🗓️" /></dt>
					<dd class="first-letter:uppercase">{longDate}{date.time ? '' : ' (horário não informado)'}</dd>
				</div>
				{#if placeLine || event.area}
					<div class="flex gap-2">
						<dt aria-label="Onde"><Art emoji="📍" /></dt>
						<dd>
							{#if event.place}
								<a href={placePath(event.place)} class="font-medium text-indigo-600 hover:underline">{event.place.name}</a
								>{#if event.location}, {event.location}{/if}
							{:else if event.location}
								{event.location}
							{/if}
							{#if event.area}
								<a href={muralHref} class="ml-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 hover:bg-gray-200">{event.area.name}</a>
							{/if}
						</dd>
					</div>
				{/if}
			</dl>

			{#if event.description}
				<p class="max-w-prose whitespace-pre-line text-gray-700">{event.description}</p>
			{/if}

			<div class="flex flex-wrap items-center gap-2 text-sm font-semibold">
				{#if !past}
					<a
						href={googleCalendarUrl(event, url)}
						target="_blank"
						rel="noopener"
						{...trackAttributes('event_calendar_clicked', { event_id: event.id, event_title: event.title, surface: 'event_page' })}
						class="rounded-full bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700">
						<Art emoji="📅" /> Salvar no Google Agenda
					</a>
				{/if}
				{#if !past}
					<ShareButton
						title={event.title}
						content={{ type: 'event', id: event.id }}
						text={eventShareText(event, shareLink(url, 'event'))}
						class="rounded-full bg-magenta px-4 py-2 font-semibold text-white hover:brightness-110"
					/>
				{/if}
				{#if event.sourceUrl}
					<a href={event.sourceUrl} target="_blank" rel="noopener" {...trackAttributes('event_source_clicked', { event_id: event.id, surface: 'event_page' })} class="rounded-full border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50">
						Ver a fonte
					</a>
				{/if}
			</div>
		</div>
	</article>

	{#if data.related.length}
		<section class="space-y-2">
			<h2 class="font-semibold text-gray-900">Mais eventos {where}</h2>
			<ul class="divide-y divide-gray-100 rounded-2xl bg-white shadow-sm">
				{#each data.related as other (other.id)}
					{@const otherDate = eventDateParts(other.startsAt)}
					<li>
						<a href={eventPath(other)} class="flex items-center gap-3 px-4 py-3 hover:bg-gray-50">
							<span class="w-12 shrink-0 text-center leading-tight text-magenta">
								<span class="font-poster block text-2xl">{otherDate.day}</span>
								<span class="block text-xs font-bold">{otherDate.month}</span>
							</span>
							<span class="min-w-0">
								<span class="block font-medium text-gray-900">{other.title}</span>
								<span class="block truncate text-sm text-gray-500">
									{[otherDate.today ? 'hoje' : otherDate.weekday, otherDate.time, other.place?.name ?? other.location].filter(Boolean).join(' · ')}
								</span>
							</span>
						</a>
					</li>
				{/each}
			</ul>
			<a href={muralHref} class="inline-block text-sm font-medium text-indigo-600 hover:underline">Ver o mural completo</a>
		</section>
	{/if}
</main>
