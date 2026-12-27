<script lang="ts">
	import { goto } from '$app/navigation';
	import type { EventPeriod } from '$lib/types/portal/events';
	import { CITY } from '$lib/utils/portal/address';
	import { WHOLE_CITY_NAME, WHOLE_CITY_SLUG, inArea } from '$lib/utils/portal/areas';
	import { PERIODS, eventDateParts, hasHappened, isInPeriod, matchesEventSearch } from '$lib/utils/portal/events';
	import { page } from '$app/state';
	import { eventJsonLd, eventPath, jsonLdScript, muralPath } from '$lib/utils/portal/seo';
	import { googleCalendarUrl } from '$lib/utils/portal/calendar';
	import type { PageProps } from './$types';
	import AreaPicker from '../../(components)/AreaPicker.svelte';
	import BrandMark from '../../(components)/BrandMark.svelte';
	import PageMeta from '../../(components)/PageMeta.svelte';
	import EventForm from '../(components)/EventForm.svelte';
	import ShareButton from '../../(components)/ShareButton.svelte';
	import { eventShareText, shareLink } from '$lib/utils/portal/share';
	import { untrack } from 'svelte';
	import { track, trackAttributes } from '$lib/analytics/posthog';

	let { data }: PageProps = $props();

	const isWholeCity = $derived(data.slug === WHOLE_CITY_SLUG);
	const areaName = $derived(isWholeCity ? 'Belo Horizonte' : (data.areas.find((area) => area.slug === data.slug)?.name ?? data.slug));
	const where = $derived(isWholeCity ? 'em Belo Horizonte' : inArea(areaName));

	const upcomingEvents = $derived(data.events.filter((event) => !hasHappened(event.startsAt)));
	let period = $state<EventPeriod>('month');
	let search = $state('');

	// As abas contam só o que bate com a busca.
	const matchingEvents = $derived(data.events.filter((event) => matchesEventSearch(event, search)));
	// Próximos eventos primeiro; os que já passaram vão para o fim (continuam lá como registro do período).
	const visibleEvents = $derived(
		matchingEvents
			.filter((event) => isInPeriod(event.startsAt, period))
			.sort((a, b) => Number(hasHappened(a.startsAt)) - Number(hasHappened(b.startsAt)))
	);
	// Centenas de cartões de uma vez deixavam o mural pesado (no celular, principalmente): mostra de 40 em 40.
	const PAGE_SIZE = 40;
	let shownCount = $state(PAGE_SIZE);
	// Trocou a aba ou a busca: volta para os primeiros.
	$effect(() => {
		void period;
		void search;
		shownCount = PAGE_SIZE;
	});
	const shownEvents = $derived(visibleEvents.slice(0, shownCount));
	// Dados para o Google: os próximos 50 (cada evento tem os dele completos na própria página).
	const JSON_LD_LIMIT = 50;

	// PostHog: busca contada quando a pessoa para de digitar (não a cada letra).
	const SEARCH_TRACK_DELAY_MS = 1_500;
	let trackedSearch = '';
	$effect(() => {
		const query = search.trim();
		if (query.length < 2 || query === trackedSearch) return;
		const timer = setTimeout(() => {
			trackedSearch = query;
			track('mural_searched', { query, results_count: visibleEvents.length, area: untrack(() => data.slug) });
		}, SEARCH_TRACK_DELAY_MS);
		return () => clearTimeout(timer);
	});

	const emptyMessage = $derived(
		search.trim()
			? `Nenhum evento com "${search.trim()}" ${{ week: 'esta semana', month: 'este mês', year: 'este ano' }[period]}.`
			: { week: 'Nenhum evento esta semana.', month: 'Nenhum evento este mês.', year: 'Nenhum evento este ano.' }[period]
	);
</script>

<!-- Só eventos futuros: o Google ignora (e pode reclamar de) eventos que já passaram. -->
<PageMeta
	title={`Eventos ${where} · Mural da comunidade`}
	description={`Agenda de eventos ${where}${isWholeCity ? '' : ', em Belo Horizonte'}: feiras, festas, cultura e esporte esta semana, este mês e este ano.`}
	jsonLd={upcomingEvents.length ? jsonLdScript(upcomingEvents.slice(0, JSON_LD_LIMIT).map((event) => eventJsonLd(event, page.url.origin + eventPath(event)))) : undefined}
/>

<main class="mx-auto min-h-dvh max-w-3xl space-y-6 bg-gray-50 p-4">
	<header class="flex items-start justify-between gap-3">
		<div class="min-w-0 flex-1">
			<BrandMark />
			<h1 class="sr-only">Eventos {where}</h1>
			<p class="mt-3 text-sm font-semibold text-magenta">Mural de eventos</p>
			<AreaPicker areas={data.areas} value={data.slug} onchoose={(slug) => {
				track('area_changed', { area: slug, previous_area: data.slug, source: 'picker', page: 'mural' });
				goto(muralPath(slug));
			}} />
			<p class="mt-1 text-sm text-gray-500">
				{CITY.replace(' · ', ', ')}
				{#if !isWholeCity}
					<span aria-hidden="true">—</span>
					<a href={muralPath(WHOLE_CITY_SLUG)} class="font-medium text-indigo-600 hover:underline">ver toda BH</a>
				{/if}
			</p>
		</div>
		<a href="/?area={data.slug}" class="shrink-0 max-sm:app:hidden rounded-full bg-white px-3 py-1.5 text-sm font-medium text-gray-700 ring-1 ring-gray-200 hover:bg-gray-100">🗺️ Mapa</a>
	</header>

	<input
		type="search"
		bind:value={search}
		placeholder="Buscar evento: funk, feira, Natal, show..."
		aria-label="Buscar evento"
		class="w-full rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none"
	/>

	<nav class="flex gap-2">
		{#each PERIODS as option (option.key)}
			<button
				type="button"
				onclick={() => {
					if (period === option.key) return;
					period = option.key;
					track('mural_period_changed', { period: option.key, area: data.slug });
				}}
				class={[
					'rounded-full border px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors sm:px-4',
					period === option.key
						? 'border-gray-900 bg-gray-900 text-white'
						: 'border-gray-200 bg-white text-gray-700 hover:bg-gray-100'
				]}
			>
				{option.label}
				<span class="opacity-70">
					{matchingEvents.filter((event) => isInPeriod(event.startsAt, option.key)).length}
				</span>
			</button>
		{/each}
	</nav>

	<section class="space-y-3">
		{#each shownEvents as event (event.id)}
			{@const date = eventDateParts(event.startsAt)}
			{@const past = hasHappened(event.startsAt)}
			<!-- Cada evento é um cartaz: a data, grande e colorida, é o que se lê primeiro. -->
			<article class={['flex overflow-hidden rounded-xl bg-white ring-1 ring-gray-200', past && 'opacity-60']}>
				<div
					class={[
						'flex w-20 shrink-0 flex-col items-center justify-center px-2 py-3 text-center text-white sm:w-24',
						past ? 'bg-gray-400' : date.today ? 'bg-laranja' : 'bg-magenta'
					]}
				>
					<span class="text-xs font-semibold">{date.today ? 'hoje' : date.weekday}</span>
					<span class="font-poster text-4xl sm:text-5xl">{date.day}</span>
					<span class="text-sm font-bold">{date.month}</span>
				</div>
				<div class="min-w-0 flex-1 p-4">
					<p class="text-sm font-semibold text-gray-500">
						{#if past}Já aconteceu{:else}{date.time ?? 'Horário não informado'}{/if}
					</p>
					<h2 class="mt-0.5 text-lg leading-snug font-bold text-gray-900">
						<a href={eventPath(event)} class="hover:text-indigo-700 hover:underline">{event.title}</a>
					</h2>
					{#if event.place || event.location || event.area}
						<p class="mt-1 text-sm text-gray-600">
							📍 {[event.place?.name, event.location].filter(Boolean).join(', ')}
							{#if event.area && (isWholeCity || event.area.slug !== data.slug)}
								<a href={muralPath(event.area.slug)} class="ml-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 hover:bg-gray-200">{event.area.name}</a>
							{/if}
						</p>
					{/if}
					{#if event.description}
						<p class="mt-2 max-w-prose text-sm whitespace-pre-line text-gray-700">{event.description}</p>
					{/if}
					{#if !past}
						<!-- Salvar na agenda: abre o Google Agenda com o evento já preenchido. -->
						<div class="mt-3 flex flex-wrap items-center gap-2">
							<a
								href={googleCalendarUrl(event, page.url.origin + eventPath(event))}
								target="_blank"
								rel="noopener"
								{...trackAttributes('event_calendar_clicked', { event_id: event.id, event_title: event.title, surface: 'mural' })}
								class="rounded-full bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
							>
								📅 Salvar no Google Agenda
							</a>
							<ShareButton
								title={event.title}
								content={{ type: 'event', id: event.id }}
								text={eventShareText(event, shareLink(page.url.origin + eventPath(event), 'event'))}
								class="rounded-full border border-gray-300 bg-white px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-100"
							/>
						</div>
					{/if}
					{#if event.sourceUrl}
						<a href={event.sourceUrl} target="_blank" rel="noopener" {...trackAttributes('event_source_clicked', { event_id: event.id, surface: 'mural' })} class="mt-2 inline-block text-xs font-medium text-indigo-600 hover:underline">
							Ver a fonte
						</a>
					{/if}
				</div>
			</article>
		{:else}
			<p class="rounded-xl bg-white p-4 text-sm text-gray-500 ring-1 ring-gray-200">{emptyMessage}</p>
		{/each}
		{#if visibleEvents.length > shownEvents.length}
			<button
				type="button"
				onclick={() => {
					shownCount += PAGE_SIZE;
					track('mural_show_more_clicked', { shown: shownCount, total: visibleEvents.length, period, area: data.slug });
				}}
				class="w-full rounded-full border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-100"
			>
				Mostrar mais ({visibleEvents.length - shownEvents.length} {visibleEvents.length - shownEvents.length === 1 ? 'evento' : 'eventos'})
			</button>
		{/if}
	</section>

	<EventForm places={data.places} streets={data.streets} areas={data.areas} defaultArea={isWholeCity ? '' : areaName} />

	<p class="text-center text-sm text-gray-500">
		Tem uma ideia, elogio ou reclamação? <a href="/contato" class="font-medium text-indigo-600 hover:underline">Fale conosco</a>
	</p>
</main>
