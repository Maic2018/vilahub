<script lang="ts">
	import { goto } from '$app/navigation';
	import type { EventPeriod } from '$lib/types/portal/events';
	import { CITY } from '$lib/utils/portal/address';
	import { WHOLE_CITY_NAME, WHOLE_CITY_SLUG, inArea } from '$lib/utils/portal/areas';
	import { PERIODS, formatEventDate, hasHappened, isInPeriod, matchesEventSearch } from '$lib/utils/portal/events';
	import { page } from '$app/state';
	import { eventJsonLd, jsonLdScript, muralPath } from '$lib/utils/portal/seo';
	import type { PageProps } from './$types';
	import AreaPicker from '../../(components)/AreaPicker.svelte';
	import BrandMark from '../../(components)/BrandMark.svelte';
	import PageMeta from '../../(components)/PageMeta.svelte';
	import EventForm from '../(components)/EventForm.svelte';

	let { data }: PageProps = $props();

	const isWholeCity = $derived(data.slug === WHOLE_CITY_SLUG);
	const areaName = $derived(isWholeCity ? 'Belo Horizonte' : (data.areas.find((area) => area.slug === data.slug)?.name ?? data.slug));
	const where = $derived(isWholeCity ? 'em Belo Horizonte' : inArea(areaName));

	const upcomingEvents = $derived(data.events.filter((event) => !hasHappened(event.startsAt)));
	let period = $state<EventPeriod>('month');
	let search = $state('');

	// As abas contam só o que bate com a busca.
	const matchingEvents = $derived(data.events.filter((event) => matchesEventSearch(event, search)));
	const visibleEvents = $derived(matchingEvents.filter((event) => isInPeriod(event.startsAt, period)));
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
	jsonLd={upcomingEvents.length ? jsonLdScript(upcomingEvents.map((event) => eventJsonLd(event, page.url.origin + page.url.pathname))) : undefined}
/>

<main class="mx-auto min-h-dvh max-w-3xl space-y-6 bg-gray-50 p-4">
	<header class="flex items-start justify-between gap-3">
		<div class="min-w-0 flex-1">
			<div class="flex flex-wrap items-center gap-x-2">
				<BrandMark />
				<span aria-hidden="true" class="text-gray-300">·</span>
				<p class="text-xs font-medium tracking-wide text-indigo-600 uppercase">Mural da comunidade</p>
			</div>
			<h1 class="sr-only">Eventos {where}</h1>
			<AreaPicker areas={data.areas} value={data.slug} onchoose={(slug) => goto(muralPath(slug))} />
			<p class="text-sm text-gray-500">
				Eventos · {CITY}
				{#if !isWholeCity}· <a href={muralPath(WHOLE_CITY_SLUG)} class="font-medium text-indigo-600 hover:underline">Ver {WHOLE_CITY_NAME}</a>{/if}
			</p>
		</div>
		<a href="/?area={data.slug}" class="shrink-0 text-sm font-medium text-indigo-600 hover:underline">← Mapa</a>
	</header>

	<input
		type="search"
		bind:value={search}
		placeholder="Buscar evento: funk, feira, Natal, show..."
		aria-label="Buscar evento"
		class="w-full rounded-full border border-gray-300 bg-white px-4 py-2 text-sm focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none"
	/>

	<nav class="flex gap-2">
		{#each PERIODS as option (option.key)}
			<button
				type="button"
				onclick={() => (period = option.key)}
				class={[
					'rounded-full border px-4 py-1.5 text-sm font-medium transition-colors',
					period === option.key
						? 'border-indigo-600 bg-indigo-600 text-white'
						: 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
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
		{#each visibleEvents as event (event.id)}
			<article class={['rounded-2xl bg-white p-4 shadow-sm', hasHappened(event.startsAt) && 'opacity-60']}>
				<p class="text-xs font-medium text-indigo-600">
					{formatEventDate(event.startsAt)}
					{#if hasHappened(event.startsAt)}<span class="text-gray-500"> · já aconteceu</span>{/if}
				</p>
				<h2 class="mt-1 text-base font-semibold text-gray-900">{event.title}</h2>
				{#if event.place || event.location || event.area}
					<p class="text-sm text-gray-500">
						📍 {[event.place?.name, event.location].filter(Boolean).join(' · ')}
						{#if event.area && (isWholeCity || event.area.slug !== data.slug)}
							<a href={muralPath(event.area.slug)} class="ml-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600 hover:bg-gray-200">{event.area.name}</a>
						{/if}
					</p>
				{/if}
				{#if event.description}
					<p class="mt-2 text-sm whitespace-pre-line text-gray-700">{event.description}</p>
				{/if}
				{#if event.sourceUrl}
					<a href={event.sourceUrl} target="_blank" rel="noopener" class="mt-2 inline-block text-xs text-indigo-600 hover:underline">
						Fonte
					</a>
				{/if}
			</article>
		{:else}
			<p class="rounded-2xl bg-white p-4 text-sm text-gray-500 shadow-sm">{emptyMessage}</p>
		{/each}
	</section>

	<EventForm places={data.places} streets={data.streets} areas={data.areas} defaultArea={isWholeCity ? '' : areaName} />

	<p class="text-center text-sm text-gray-500">
		Tem uma ideia, elogio ou reclamação? <a href="/contato" class="font-medium text-indigo-600 hover:underline">Fale conosco</a>
	</p>
</main>
