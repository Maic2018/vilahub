<script lang="ts">
	import Art from '$lib/illustrations/Art.svelte';
	import { page } from '$app/state';
	import { googleCalendarUrl } from '$lib/utils/portal/calendar';
	import { dateKey, eventDateParts } from '$lib/utils/portal/events';
	import { eventJsonLd, eventPath, jsonLdScript, muralPath, placePath } from '$lib/utils/portal/seo';
	import { trackAttributes } from '$lib/analytics/posthog';
	import { WHOLE_CITY_SLUG } from '$lib/utils/portal/areas';
	import BrandMark from '../(components)/BrandMark.svelte';
	import PageMeta from '../(components)/PageMeta.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const DAY_FORMAT = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: 'numeric', month: 'long' });
	// Um bloco por dia: 30/12, a véspera (31/12) e 1º de janeiro são os mais procurados.
	const days = $derived.by(() => {
		const groups = new Map<string, typeof data.events>();
		for (const event of data.events) {
			const key = dateKey(new Date(event.startsAt));
			groups.set(key, [...(groups.get(key) ?? []), event]);
		}
		return [...groups].map(([key, events]) => ({ key, label: DAY_FORMAT.format(new Date(events[0].startsAt)), events }));
	});
	const dayNote = (key: string) => (key.endsWith('-12-31') ? 'Véspera · virada do ano' : key.endsWith('-01-01') ? 'Ano-Novo' : null);

	const title = $derived(`Réveillon ${data.year} em BH: virada do ano, festas, shows e onde ver os fogos`);
	const description = $derived(
		`Onde passar a virada ${data.year - 1}/${data.year} em BH: ${data.events.length} festas, shows, missas e eventos do Réveillon em Belo Horizonte e ${data.spots.length} lugares para ver os fogos.`
	);
</script>

<PageMeta {title} {description} jsonLd={data.events.length ? jsonLdScript(data.events.map((event) => eventJsonLd(event, page.url.origin + eventPath(event)))) : undefined} />

<main class="mx-auto min-h-dvh max-w-3xl space-y-6 bg-gray-50 p-4">
	<header class="space-y-3">
		<BrandMark />
		<p class="text-sm font-semibold text-amber-700"><Art emoji="🥂" /> Virada {data.year - 1}/{data.year}</p>
		<h1 class="font-poster text-3xl leading-tight text-gray-900 sm:text-4xl">Réveillon {data.year} em BH</h1>
		<p class="max-w-prose text-gray-700">
			Onde passar a virada do ano em Belo Horizonte: festas de Réveillon, shows, bailes, missas de Ano-Novo e os lugares com vista
			para os fogos, com data, horário, endereço e o link da fonte.
		</p>
		<div class="flex flex-wrap gap-2">
			<a href="/?filtro=reveillon" class="rounded-full bg-amber-700 px-4 py-2 text-sm font-bold text-white hover:bg-amber-800"><Art emoji="🗺️" /> Ver no mapa</a>
			<a href={`${muralPath(WHOLE_CITY_SLUG)}?tipo=reveillon`} class="rounded-full border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100">
				Mural de eventos
			</a>
		</div>
	</header>

	<section class="space-y-5" aria-labelledby="reveillon-eventos">
		<h2 id="reveillon-eventos" class="text-xl font-bold text-gray-900">Onde passar a virada em BH: festas e eventos</h2>
		{#each days as day (day.key)}
			<div class="space-y-2">
				<h3 class="flex items-baseline gap-2 text-sm font-bold text-gray-500 uppercase">
					{day.label}
					{#if dayNote(day.key)}<span class="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800 normal-case">{dayNote(day.key)}</span>{/if}
				</h3>
				<ul class="divide-y divide-gray-100 overflow-hidden rounded-xl bg-white ring-1 ring-gray-200">
					{#each day.events as event (event.id)}
						{@const time = eventDateParts(event.startsAt).time}
						<li class="flex gap-3 p-4">
							<span class="w-12 shrink-0 text-sm font-bold text-amber-700">{time ?? '—'}</span>
							<div class="min-w-0 flex-1">
								<a href={eventPath(event)} class="font-semibold text-gray-900 hover:text-indigo-700 hover:underline">{event.title}</a>
								{#if event.place || event.location}
									<p class="mt-0.5 text-sm text-gray-600"><Art emoji="📍" /> {[event.place?.name, event.location].filter(Boolean).join(', ')}</p>
								{/if}
								<div class="mt-2 flex flex-wrap items-center gap-2">
									{#if event.area}
										<a href={muralPath(event.area.slug)} class="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 hover:bg-gray-200">{event.area.name}</a>
									{/if}
									<a
										href={googleCalendarUrl(event, page.url.origin + eventPath(event))}
										target="_blank"
										rel="noopener"
										{...trackAttributes('event_calendar_clicked', { event_id: event.id, event_title: event.title, surface: 'reveillon' })}
										class="text-xs font-semibold text-indigo-600 hover:underline"
									>
										<Art emoji="📅" /> Salvar na agenda
									</a>
								</div>
							</div>
						</li>
					{/each}
				</ul>
			</div>
		{:else}
			<p class="rounded-xl bg-white p-4 text-sm text-gray-500 ring-1 ring-gray-200">
				A agenda do Réveillon {data.year} ainda não saiu. Enquanto isso, veja o <a href={muralPath(WHOLE_CITY_SLUG)} class="font-medium text-indigo-600 hover:underline">mural de eventos de BH</a>.
			</p>
		{/each}
	</section>

	{#if data.spots.length}
		<section class="space-y-2" aria-labelledby="reveillon-lugares">
			<h2 id="reveillon-lugares" class="text-xl font-bold text-gray-900">Onde ver os fogos em BH</h2>
			<p class="text-sm text-gray-600">Mirantes, orla da Pampulha, praças altas e rooftops com vista para a cidade.</p>
			<ul class="grid gap-2 sm:grid-cols-2">
				{#each data.spots as spot (spot.id)}
					<li>
						<a href={placePath(spot)} class="block rounded-xl bg-white p-3 ring-1 ring-gray-200 hover:ring-amber-400">
							<span class="font-semibold text-gray-900">{spot.name}</span>
							{#if spot.community ?? spot.neighborhood}<span class="block text-xs text-gray-500">{spot.community ?? spot.neighborhood}</span>{/if}
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
</main>
