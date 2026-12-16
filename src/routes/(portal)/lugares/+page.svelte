<script lang="ts">
	import type { AreaKind } from '$lib/types/portal/areas';
	import { AREA_KINDS } from '$lib/utils/portal/areas';
	import { areaPath } from '$lib/utils/portal/seo';
	import type { PageProps } from './$types';
	import PageMeta from '../(components)/PageMeta.svelte';
	import BrandMark from '../(components)/BrandMark.svelte';

	let { data }: PageProps = $props();

	// Comunidades e aglomerados primeiro; bairros (centenas) agrupados por regional.
	const communities = $derived(
		(['aglomerado', 'comunidade'] as AreaKind[]).map((kind) => ({ kind, areas: data.areas.filter((area) => area.kind === kind) }))
	);
	const regionals = $derived.by(() => {
		const byRegional = Map.groupBy(
			data.areas.filter((area) => area.kind === 'bairro'),
			(area) => area.regional ?? 'Sem regional'
		);
		return [...byRegional].sort(([a], [b]) => a.localeCompare(b, 'pt-BR'));
	});
	const total = $derived(data.areas.reduce((sum, area) => sum + area.placeCount, 0));
</script>

<PageMeta
	title="Lugares de Belo Horizonte por bairro e comunidade"
	description={`Comércios, serviços, restaurantes, igrejas, escolas e praças de ${data.areas.length} bairros, vilas e aglomerados de Belo Horizonte.`}
/>

{#snippet areaLinks(areas: typeof data.areas)}
	<ul class="grid gap-1 p-2 sm:grid-cols-2">
		{#each areas as area (area.slug)}
			<li>
				<a href={areaPath(area.slug)} class="flex justify-between gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-gray-50">
					<span class="font-medium text-gray-900">{area.name}</span>
					<span class="text-gray-400">{area.placeCount}</span>
				</a>
			</li>
		{/each}
	</ul>
{/snippet}

<main class="mx-auto min-h-dvh max-w-2xl space-y-6 bg-gray-50 p-4">
	<header class="flex items-center justify-between">
		<div>
			<div class="flex flex-wrap items-center gap-x-2">
				<BrandMark />
				<span aria-hidden="true" class="text-gray-300">·</span>
				<p class="text-xs font-medium tracking-wide text-indigo-600 uppercase">Lugares</p>
			</div>
			<h1 class="text-3xl font-extrabold text-gray-900">Belo Horizonte</h1>
			<p class="text-sm text-gray-500">{total} lugares em {data.areas.length} bairros e comunidades</p>
		</div>
		<a href="/" class="text-sm font-medium text-indigo-600 hover:underline">← Mapa</a>
	</header>

	{#each communities as { kind, areas } (kind)}
		{#if areas.length}
			<section class="rounded-2xl bg-white shadow-sm">
				<h2 class="border-b border-gray-100 px-4 py-3 font-semibold" style:color={AREA_KINDS[kind].color}>
					{AREA_KINDS[kind].plural} <span class="font-normal text-gray-400">{areas.length}</span>
				</h2>
				{@render areaLinks(areas)}
			</section>
		{/if}
	{/each}

	<section class="space-y-3">
		<h2 class="font-semibold text-gray-900">Bairros por regional</h2>
		{#each regionals as [regional, areas] (regional)}
			<!-- Fechado só na tela: a lista continua no HTML, então o Google lê os links mesmo assim. -->
			<details class="group rounded-2xl bg-white shadow-sm">
				<summary
					class="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl px-4 py-3 hover:bg-gray-50 [&::-webkit-details-marker]:hidden"
				>
					<h3 class="font-semibold text-gray-900">{regional} <span class="font-normal text-gray-400">{areas.length}</span></h3>
					<span aria-hidden="true" class="text-gray-400 transition-transform group-open:rotate-180">▾</span>
				</summary>
				<div class="border-t border-gray-100">{@render areaLinks(areas)}</div>
			</details>
		{/each}
	</section>
</main>
