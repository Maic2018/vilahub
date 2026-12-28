<script lang="ts">
	import Art from '$lib/illustrations/Art.svelte';
	import { goto, replaceState } from '$app/navigation';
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
	import { onMount, untrack } from 'svelte';
	import { festiveSeason, moodFor } from '$lib/utils/portal/moods';
	import { fade } from 'svelte/transition';
	import SeasonFinger from '$lib/components/SeasonFinger.svelte';
	import {
		EVENT_KINDS,
		EVENT_KIND_KEYS,
		EVENT_SHIFTS,
		FEATURED_KINDS,
		isKindInSeason,
		eventKinds,
		findEventKind,
		matchesShift,
		type EventKind,
		type EventShift
	} from '$lib/utils/portal/eventFilters';
	import { track, trackAttributes } from '$lib/analytics/posthog';

	let { data }: PageProps = $props();
	const season = festiveSeason(new Date());

	// Celular: as abas de período não cabem e a fileira rola para o lado. O dedo da época mostra que dá para
	// arrastar (só se a fileira passar da tela), até a pessoa tocar ou rolar a fileira, ou por 10 s.
	let periodNav: HTMLElement;
	let swipeHint = $state(false);
	const stopSwipeHint = () => (swipeHint = false);
	onMount(() => {
		swipeHint = periodNav.scrollWidth > periodNav.clientWidth;
		const timer = setTimeout(stopSwipeHint, 10_000);
		return () => clearTimeout(timer);
	});

	const isWholeCity = $derived(data.slug === WHOLE_CITY_SLUG);
	const areaName = $derived(isWholeCity ? 'Belo Horizonte' : (data.areas.find((area) => area.slug === data.slug)?.name ?? data.slug));
	const where = $derived(isWholeCity ? 'em Belo Horizonte' : inArea(areaName));

	const upcomingEvents = $derived(data.events.filter((event) => !hasHappened(event.startsAt)));
	let period = $state<EventPeriod>('month');
	let search = $state('');

	// Filtros (no modal do botão "Filtros"). O tipo vai no link (/mural?tipo=musica) para compartilhar a lista filtrada.
	let kind = $state<EventKind | null>(findEventKind(page.url.searchParams.get('tipo')));
	let shift = $state<EventShift>('any');
	const filterCount = $derived(Number(!!kind) + Number(shift !== 'any'));
	const anyFilter = $derived(filterCount > 0 || !!search.trim());

	// Tipo deduzido uma vez por evento (o texto não muda).
	const tagged = $derived(data.events.map((event) => ({ event, kinds: eventKinds(event) })));
	// Busca + horário (sem o tipo): base para contar cada tipo.
	const baseItems = $derived(
		tagged.filter((item) => matchesEventSearch(item.event, search) && matchesShift(item.event.startsAt, shift))
	);
	// As abas contam o que bate com a busca e com todos os filtros.
	const matchingEvents = $derived(baseItems.filter((item) => !kind || item.kinds.includes(kind)).map((item) => item.event));

	// Tipos do período escolhido: como no mapa, Réveillon primeiro e o resto do que tem mais evento para o que tem
	// menos. Tipo sem evento (ou fora de época, como Natal depois do dia 25) some; o marcado fica, para desmarcar.
	const featuredRank = (key: EventKind) => (FEATURED_KINDS.includes(key) ? FEATURED_KINDS.indexOf(key) : FEATURED_KINDS.length);
	const kindOptions = $derived(
		EVENT_KIND_KEYS.map((key) => ({
			key,
			count: baseItems.filter((item) => item.kinds.includes(key) && isInPeriod(item.event.startsAt, period)).length
		}))
			.filter((option) => option.key === kind || (option.count > 0 && isKindInSeason(option.key)))
			.sort((a, b) => featuredRank(a.key) - featuredRank(b.key) || b.count - a.count)
	);
	// Botão marcado com a cor do filtro igual no mapa (Réveillon dourado, Natal verde...); os outros, índigo.
	const kindMood = (key: EventKind) => {
		const mapFilter = EVENT_KINDS[key].mapFilter;
		return mapFilter ? moodFor(mapFilter) : null;
	};
	const periodBaseCount = $derived(baseItems.filter((item) => isInPeriod(item.event.startsAt, period)).length);

	let filtersDialog: HTMLDialogElement;
	function openFilters() {
		filtersDialog.showModal();
		track('mural_filters_toggled', { open: true, area: data.slug });
	}
	function chooseKind(next: EventKind | null) {
		kind = kind === next ? null : next;
		track('mural_kind_changed', { kind: kind ?? 'all', period, area: data.slug });
	}
	$effect(() => {
		const url = new URL(untrack(() => page.url));
		if (kind) url.searchParams.set('tipo', EVENT_KINDS[kind].slug);
		else url.searchParams.delete('tipo');
		if (url.href !== untrack(() => page.url.href)) replaceState(url, {});
	});
	function clearFilters({ keepSearch = false } = {}) {
		kind = null;
		shift = 'any';
		if (!keepSearch) search = '';
		track('mural_filters_cleared', { area: data.slug });
	}
	function trackFilter(name: string, value: string) {
		track('mural_filter_changed', { filter: name, value, period, area: data.slug });
	}
	const shiftLabel = $derived(EVENT_SHIFTS.find((option) => option.key === shift)!.label);
	// Próximos eventos primeiro; os que já passaram vão para o fim (continuam lá como registro do período).
	const visibleEvents = $derived(
		matchingEvents
			.filter((event) => isInPeriod(event.startsAt, period))
			.sort((a, b) => Number(hasHappened(a.startsAt)) - Number(hasHappened(b.startsAt)))
	);
	// Centenas de cartões de uma vez deixavam o mural pesado (no celular, principalmente): mostra de 40 em 40.
	const PAGE_SIZE = 40;
	let shownCount = $state(PAGE_SIZE);
	// Trocou a aba, a busca ou um filtro: volta para os primeiros.
	$effect(() => {
		void period;
		void search;
		void kind;
		void shift;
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

	const CHIP = 'rounded-full border px-3 py-1.5 text-sm font-medium transition-colors';
	const PERIOD_TEXT: Record<EventPeriod, string> = { week: 'esta semana', month: 'este mês', nextMonth: 'no próximo mês', year: 'este ano' };
	const emptyMessage = $derived(
		search.trim()
			? `Nenhum evento com "${search.trim()}" ${PERIOD_TEXT[period]}${filterCount ? ' com estes filtros' : ''}.`
			: `Nenhum evento ${PERIOD_TEXT[period]}${filterCount ? ' com estes filtros' : ''}.`
	);
	// Sem nada no período, mas tem em outro: sugere a aba (o filtro continua marcado).
	const otherPeriod = $derived(
		visibleEvents.length ? null : (PERIODS.find((option) => option.key !== period && matchingEvents.some((event) => isInPeriod(event.startsAt, option.key))) ?? null)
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
		<a href="/?area={data.slug}" class="shrink-0 max-sm:app:hidden rounded-full bg-white px-3 py-1.5 text-sm font-medium text-gray-700 ring-1 ring-gray-200 hover:bg-gray-100"><Art emoji="🗺️" /> Mapa</a>
	</header>

	<!-- Época do Réveillon (26/12 a 06/01): atalho para a página da virada. -->
	{#if season === 'newYear'}
		<a
			href="/reveillon"
			onclick={() => track('reveillon_link_clicked', { surface: 'mural' })}
			class="block rounded-xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800 ring-1 ring-amber-200 hover:bg-amber-100"
		>
			<Art emoji="🥂" /> Réveillon em BH: a virada dia a dia e onde ver os fogos <span aria-hidden="true">→</span>
		</a>
	{/if}

	<input
		type="search"
		bind:value={search}
		placeholder="Buscar evento: funk, feira, Natal, show..."
		aria-label="Buscar evento"
		class="w-full rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none"
	/>

	<!-- Quatro abas não cabem no celular: a fileira rola para o lado. Tocar ou rolar encerra a dica
	     (scroll não borbulha, por isso a captura). -->
	<div class="relative" onpointerdowncapture={stopSwipeHint} onscrollcapture={stopSwipeHint}>
	<nav bind:this={periodNav} class="flex scrollbar-none gap-2 overflow-x-auto">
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
	{#if swipeHint}
		<span aria-hidden="true" class="swipe-finger pointer-events-none absolute right-8 -bottom-7 z-10 select-none sm:hidden" out:fade={{ duration: 300 }}>
			<SeasonFinger />
		</span>
	{/if}
	</div>

	<!-- Botão Filtros + o que está marcado (cada um sai no ✕, sem abrir o modal). -->
	<div class="flex flex-wrap items-center gap-2">
		<button
			type="button"
			onclick={openFilters}
			aria-haspopup="dialog"
			class={[
				'inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors',
				filterCount ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-gray-300 bg-white text-gray-800 hover:bg-gray-100'
			]}
		>
			<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" class="h-4 w-4" aria-hidden="true">
				<path d="M3 5h14M6 10h8M8.5 15h3" />
			</svg>
			Filtrar por tipo
			{#if filterCount}<span class="rounded-full bg-white px-1.5 text-xs text-indigo-700">{filterCount}</span>{/if}
		</button>
		{#if kind}
			<button type="button" onclick={() => chooseKind(null)} class="rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100" aria-label={`Tirar filtro ${EVENT_KINDS[kind].label}`}>
				<Art emoji={EVENT_KINDS[kind].emoji} /> {EVENT_KINDS[kind].label} ✕
			</button>
		{/if}
		{#if shift !== 'any'}
			<button type="button" onclick={() => (shift = 'any')} class="rounded-full bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100" aria-label={`Tirar filtro ${shiftLabel}`}>
				{shiftLabel} ✕
			</button>
		{/if}
		{#if filterCount > 1}
			<button type="button" onclick={() => clearFilters({ keepSearch: true })} class="rounded-full px-2 py-1.5 text-sm font-medium text-magenta hover:underline">Limpar</button>
		{/if}
	</div>

	<!-- Modal dos filtros: no celular sobe de baixo (folha); no computador fica no meio. Os filtros valem na hora. -->
	<dialog
		bind:this={filtersDialog}
		aria-labelledby="mural-filtros-titulo"
		onclick={(event) => event.target === filtersDialog && filtersDialog.close()}
		class="m-0 mt-auto max-h-[85dvh] w-full max-w-none rounded-t-2xl bg-white p-0 text-gray-900 shadow-xl backdrop:bg-gray-900/50 sm:m-auto sm:max-w-lg sm:rounded-2xl"
	>
		<div class="flex max-h-[85dvh] flex-col">
			<header class="flex items-center justify-between border-b border-gray-100 px-5 py-4">
				<h2 id="mural-filtros-titulo" class="text-lg font-bold">Filtros</h2>
				<button type="button" onclick={() => filtersDialog.close()} class="rounded-full p-1.5 text-gray-500 hover:bg-gray-100" aria-label="Fechar">
					<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" class="h-5 w-5" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg>
				</button>
			</header>

			<div class="space-y-6 overflow-y-auto px-5 py-5">
				<fieldset>
					<legend class="mb-1 text-sm font-semibold text-gray-900">Tipo de evento</legend>
					<p class="mb-3 text-xs text-gray-500">Os que têm evento {PERIOD_TEXT[period]}.</p>
					<div class="flex flex-wrap gap-2">
						<button
							type="button"
							onclick={() => chooseKind(null)}
							aria-pressed={!kind}
							class={[CHIP, !kind ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-100']}
						>
							Todos <span class="opacity-70">{periodBaseCount}</span>
						</button>
						{#each kindOptions as option (option.key)}
							<button
								type="button"
								onclick={() => chooseKind(option.key)}
								aria-pressed={kind === option.key}
								style:background-color={kind === option.key ? kindMood(option.key)?.accent : undefined}
								style:border-color={kind === option.key ? kindMood(option.key)?.accent : undefined}
								style:color={kind === option.key ? kindMood(option.key)?.onAccent : undefined}
								class={[CHIP, kind === option.key ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-100']}
							>
								<Art emoji={EVENT_KINDS[option.key].emoji} /> {EVENT_KINDS[option.key].label} <span class="opacity-70">{option.count}</span>
							</button>
						{/each}
					</div>
				</fieldset>

				<fieldset>
					<legend class="mb-3 text-sm font-semibold text-gray-900">Horário</legend>
					<div class="flex flex-wrap gap-2">
						{#each EVENT_SHIFTS as option (option.key)}
							<button
								type="button"
								onclick={() => {
									shift = option.key;
									trackFilter('shift', option.key);
								}}
								aria-pressed={shift === option.key}
								class={[CHIP, shift === option.key ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-100']}
							>
								{#if option.emoji}<Art emoji={option.emoji} />{/if} {option.label}
							</button>
						{/each}
					</div>
				</fieldset>
			</div>

			<footer class="flex items-center justify-between gap-3 border-t border-gray-100 px-5 py-4">
				<button type="button" onclick={() => clearFilters({ keepSearch: true })} disabled={!filterCount} class="text-sm font-semibold text-gray-700 underline disabled:text-gray-300 disabled:no-underline">
					Limpar
				</button>
				<button type="button" onclick={() => filtersDialog.close()} class="rounded-full bg-gray-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-gray-700">
					Ver {visibleEvents.length} {visibleEvents.length === 1 ? 'evento' : 'eventos'}
				</button>
			</footer>
		</div>
	</dialog>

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
							<Art emoji="📍" /> {[event.place?.name, event.location].filter(Boolean).join(', ')}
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
								<Art emoji="📅" /> Salvar no Google Agenda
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
			<div class="rounded-xl bg-white p-4 text-sm text-gray-500 ring-1 ring-gray-200">
				<p>{emptyMessage}</p>
				<div class="mt-2 flex flex-wrap gap-3">
					{#if otherPeriod}
						<button type="button" onclick={() => (period = otherPeriod.key)} class="font-semibold text-indigo-600 hover:underline">
							Ver {otherPeriod.label.toLowerCase()}
						</button>
					{/if}
					{#if anyFilter}
						<button type="button" onclick={() => clearFilters()} class="font-semibold text-magenta hover:underline">Limpar filtros</button>
					{/if}
				</div>
			</div>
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

<style>
	/* Celular: o dedo arrasta a fileira de períodos da direita para a esquerda, 6 vezes (~9,6 s). */
	.swipe-finger {
		animation: swipe-finger 1.6s ease-in-out 6 both;
		filter: drop-shadow(0 2px 3px rgb(0 0 0 / 0.25));
	}

	@keyframes swipe-finger {
		0% {
			opacity: 0;
			transform: translateX(0) rotate(-10deg);
		}
		15% {
			opacity: 1;
		}
		75% {
			opacity: 1;
			transform: translateX(-9rem) rotate(-20deg);
		}
		100% {
			opacity: 0;
			transform: translateX(-9rem) rotate(-20deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.swipe-finger {
			animation: none;
		}
	}
</style>
