<script lang="ts">
	import ArtLabel from '$lib/illustrations/ArtLabel.svelte';
	import type { Snippet } from 'svelte';
	import { track } from '$lib/analytics/posthog';
	import type { Category, EventTheme, Occasion, PlaceFilter, PlaceTag } from '$lib/types/portal/places';
	import { EVENT_THEMES, isThemeInSeason } from '$lib/utils/portal/eventThemes';
	import type { Mood } from '$lib/utils/portal/moods';
	import { OCCASIONS } from '$lib/utils/portal/occasions';
	import { CATEGORIES } from '$lib/utils/portal/places';

	interface Props {
		/** Só categoria e ocasiões importam: serve para pontos completos e para as bolinhas da cidade toda. */
		places: { category: Category; occasions: PlaceTag[] }[];
		filter: PlaceFilter;
		/** Clima do filtro marcado: o botão marcado usa a cor dele. */
		mood?: Mood | null;
		/** Temas dos eventos com alfinete (corrida, Natal): um item por evento, para contar. */
		events?: { themes: EventTheme[] }[];
		/** Celular, nada marcado: o botão "Filtros" brilha (neon suave) enquanto durar a dica, para chamar o primeiro toque. */
		blinkAll?: boolean;
		/** Dica desenhada dentro do botão "Todos" (o dedo que toca nele, no computador). */
		allHint?: Snippet;
		/** Dica desenhada dentro do botão "Filtros" (o dedo que toca nele, no celular). */
		filtersHint?: Snippet;
	}

	let { places, filter = $bindable(), mood = null, events = [], blinkAll = false, allHint, filtersHint }: Props = $props();

	// Celular: no lugar do "Todos", o botão "Filtros" abre um modal com todos os filtros (a fileira só desliza).
	let dialog: HTMLDialogElement;
	function openModal() {
		dialog.showModal();
		track('map_filters_modal_opened', { filter });
	}
	function choose(key: PlaceFilter) {
		// Clicar no filtro já marcado desmarca tudo.
		filter = filter === key ? 'none' : key;
		dialog?.close();
	}

	// Fechado mostra só o Todos e dois destaques, nesta ordem: Réveillon e Para um date. Destaque sem nada na
	// região dá a vaga para o próximo filtro que tem. O resto fica no "+N filtros" para o cabeçalho não cobrir o mapa.
	// No celular, que desliza para o lado, os destaques vêm primeiro e o resto vem em seguida.
	const PREFERRED: PlaceFilter[] = ['newYear', 'date'];
	const FEATURED_SLOTS = 2;
	let expanded = $state(false);

	const available = $derived(
		[
			{ key: 'all' as PlaceFilter, label: 'Todos', count: places.length },
			...(Object.keys(OCCASIONS) as Occasion[]).map((occasion) => ({
				key: occasion as PlaceFilter,
				label: `${OCCASIONS[occasion].emoji} ${OCCASIONS[occasion].label}`,
				count: places.filter((place) => place.occasions.includes(occasion)).length
			})),
			...(Object.keys(EVENT_THEMES) as EventTheme[]).filter((theme) => isThemeInSeason(theme)).map((theme) => ({
				key: theme as PlaceFilter,
				label: `${EVENT_THEMES[theme].emoji} ${EVENT_THEMES[theme].label}`,
				// Réveillon conta também os lugares para ver a virada.
				count: events.filter((event) => event.themes.includes(theme)).length + (theme === 'newYear' ? places.filter((place) => place.occasions.includes('newYear')).length : 0)
			})),
			...(Object.keys(CATEGORIES) as Category[]).map((category) => ({
				key: category as PlaceFilter,
				label: `${CATEGORIES[category].emoji} ${CATEGORIES[category].label}`,
				count: places.filter((place) => place.category === category).length
			}))
		]
			.filter((option) => option.key === 'all' || option.key === filter || option.count > 0)
	);
	const featured = $derived.by(() => {
		const keys = available.filter((option) => option.key !== 'all' && option.key !== filter && option.count > 0).map((option) => option.key);
		const picks = [...PREFERRED.filter((key) => keys.includes(key)), ...keys.filter((key) => !PREFERRED.includes(key))].slice(0, FEATURED_SLOTS);
		return ['all' as PlaceFilter, ...picks];
	});
	const rank = (key: PlaceFilter) => (featured.includes(key) ? featured.indexOf(key) : featured.length);
	const options = $derived([...available].sort((a, b) => rank(a.key) - rank(b.key)));
	// No celular todos ficam numa faixa que desliza para o lado; no computador os extras esperam o "+N filtros".
	const isExtra = (key: PlaceFilter) => !expanded && !featured.includes(key) && key !== filter;
	const hiddenCount = $derived(options.filter((option) => isExtra(option.key)).length);
	// Celular: ao lado do "Filtros" só o primeiro destaque (Réveillon) e o filtro marcado; o resto fica no modal.
	const isMobileHidden = (key: PlaceFilter) => key === 'all' || (key !== filter && key !== featured[1]);
</script>

<!-- Celular: py-2 (com margens negativas) dá espaço para o brilho do "Todos" não ser cortado pela faixa que rola. -->
<nav
	class="-mb-1.5 flex flex-wrap gap-2 py-2 sm:mt-3 sm:mb-0 sm:py-0"
	aria-label="Categorias"
>
	<button
		type="button"
		onclick={openModal}
		aria-haspopup="dialog"
		class={[
			'relative inline-flex shrink-0 items-center gap-1.5 rounded-full border border-gray-300 bg-white px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-gray-800 sm:hidden',
			blinkAll && 'blink'
		]}
	>
		<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" class="h-4 w-4" aria-hidden="true">
			<path d="M3 5h14M6 10h8M8.5 15h3" />
		</svg>
		Filtros
		{#if filtersHint}{@render filtersHint()}{/if}
	</button>
	{#each options as option (option.key)}
		<button
			type="button"
			// Clicar no filtro já marcado desmarca tudo.
			onclick={() => (filter = filter === option.key ? 'none' : option.key)}
			aria-pressed={filter === option.key}
			style:background-color={filter === option.key ? mood?.accent : undefined}
			style:border-color={filter === option.key ? mood?.accent : undefined}
			style:color={filter === option.key ? mood?.onAccent : undefined}
			class={[
				'relative shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors',
				isExtra(option.key) && 'sm:hidden',
				isMobileHidden(option.key) && 'max-sm:hidden',
				filter === option.key
					? 'border-indigo-600 bg-indigo-600 text-white'
					: 'border-gray-200 bg-white/80 text-gray-700 hover:bg-white'
			]}
		>
			<ArtLabel label={option.label} /> <span class="opacity-70">{option.count}</span>
			{#if option.key === 'all' && allHint}{@render allHint()}{/if}
		</button>
	{/each}

	{#if expanded || hiddenCount > 0}
		<button
			type="button"
			onclick={() => {
				expanded = !expanded;
				track('map_filters_expanded', { expanded });
			}}
			aria-expanded={expanded}
			class="hidden rounded-full px-3 py-1.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50 sm:inline-block"
		>
			{expanded ? 'Menos ▴' : `+${hiddenCount} filtros ▾`}
		</button>
	{/if}
</nav>

<!-- Modal do celular: folha que sobe de baixo com todos os filtros; tocar em um marca e fecha. -->
<dialog
	bind:this={dialog}
	aria-labelledby="map-filtros-titulo"
	onclick={(event) => event.target === dialog && dialog.close()}
	class="m-0 mt-auto max-h-[85dvh] w-full max-w-none rounded-t-2xl bg-white p-0 text-gray-900 shadow-xl backdrop:bg-gray-900/50"
>
	<div class="flex max-h-[85dvh] flex-col">
		<header class="flex items-center justify-between border-b border-gray-100 px-5 py-4">
			<h2 id="map-filtros-titulo" class="text-lg font-bold">Filtros</h2>
			<button type="button" onclick={() => dialog.close()} class="rounded-full p-1.5 text-gray-500 hover:bg-gray-100" aria-label="Fechar">
				<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" class="h-5 w-5" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" /></svg>
			</button>
		</header>
		<div class="flex flex-wrap gap-2 overflow-y-auto px-5 py-5">
			{#each options as option (option.key)}
				<button
					type="button"
					onclick={() => choose(option.key)}
					aria-pressed={filter === option.key}
					style:background-color={filter === option.key ? mood?.accent : undefined}
					style:border-color={filter === option.key ? mood?.accent : undefined}
					style:color={filter === option.key ? mood?.onAccent : undefined}
					class={[
						'rounded-full border px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors',
						filter === option.key ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-100'
					]}
				>
					<ArtLabel label={option.label} /> <span class="opacity-70">{option.count}</span>
				</button>
			{/each}
		</div>
	</div>
</dialog>

<style>
	/* Só no celular: brilho neon suave que acende e apaga devagar enquanto durar a dica. */
	@media (max-width: 639px) and (prefers-reduced-motion: no-preference) {
		.blink {
			animation: neon 1.4s ease-in-out infinite;
		}
	}

	@keyframes neon {
		50% {
			border-color: var(--color-indigo-400);
			background-color: var(--color-indigo-50);
			color: var(--color-indigo-700);
			box-shadow:
				0 0 6px 1px rgb(129 140 248 / 0.7),
				0 0 16px 4px rgb(192 132 252 / 0.45);
		}
	}
</style>
