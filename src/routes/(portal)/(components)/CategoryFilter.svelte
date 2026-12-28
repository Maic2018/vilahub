<script lang="ts">
	import { track } from '$lib/analytics/posthog';
	import type { Category, EventTheme, Occasion, PlaceFilter } from '$lib/types/portal/places';
	import { EVENT_THEMES } from '$lib/utils/portal/eventThemes';
	import type { Mood } from '$lib/utils/portal/moods';
	import { OCCASIONS } from '$lib/utils/portal/occasions';
	import { CATEGORIES } from '$lib/utils/portal/places';

	interface Props {
		/** Só categoria e ocasiões importam: serve para pontos completos e para as bolinhas da cidade toda. */
		places: { category: Category; occasions: Occasion[] }[];
		filter: PlaceFilter;
		/** Clima do filtro marcado: o botão marcado usa a cor dele. */
		mood?: Mood | null;
		/** Temas dos eventos com alfinete (corrida, Natal): um item por evento, para contar. */
		events?: { themes: EventTheme[] }[];
		/** Celular, nada marcado: o "Todos" brilha (neon suave) enquanto durar a dica, para chamar o primeiro toque. */
		blinkAll?: boolean;
	}

	let { places, filter = $bindable(), mood = null, events = [], blinkAll = false }: Props = $props();

	// Fechado mostra só Todos, Para um date e Natal (os destaques); o resto fica no "+N filtros" para o cabeçalho não cobrir o mapa.
	// No celular, que desliza para o lado, os destaques vêm primeiro e o resto vem em seguida.
	const FEATURED: PlaceFilter[] = ['all', 'date', 'christmas'];
	const featuredRank = (key: PlaceFilter) => (FEATURED.includes(key) ? FEATURED.indexOf(key) : FEATURED.length);
	let expanded = $state(false);

	const options = $derived(
		[
			{ key: 'all' as PlaceFilter, label: 'Todos', count: places.length },
			...(Object.keys(OCCASIONS) as Occasion[]).map((occasion) => ({
				key: occasion as PlaceFilter,
				label: `${OCCASIONS[occasion].emoji} ${OCCASIONS[occasion].label}`,
				count: places.filter((place) => place.occasions.includes(occasion)).length
			})),
			...(Object.keys(EVENT_THEMES) as EventTheme[]).map((theme) => ({
				key: theme as PlaceFilter,
				label: `${EVENT_THEMES[theme].emoji} ${EVENT_THEMES[theme].label}`,
				count: events.filter((event) => event.themes.includes(theme)).length
			})),
			...(Object.keys(CATEGORIES) as Category[]).map((category) => ({
				key: category as PlaceFilter,
				label: `${CATEGORIES[category].emoji} ${CATEGORIES[category].label}`,
				count: places.filter((place) => place.category === category).length
			}))
		]
			.filter((option) => option.key === 'all' || option.key === filter || option.count > 0)
			.sort((a, b) => featuredRank(a.key) - featuredRank(b.key))
	);
	// No celular todos ficam numa faixa que desliza para o lado; no computador os extras esperam o "+N filtros".
	const isExtra = (key: PlaceFilter) => !expanded && !FEATURED.includes(key) && key !== filter;
	const hiddenCount = $derived(options.filter((option) => isExtra(option.key)).length);
</script>

<!-- Celular: py-2 (com margens negativas) dá espaço para o brilho do "Todos" não ser cortado pela faixa que rola. -->
<nav
	class="-mx-3 -mb-1.5 flex scrollbar-none gap-2 overflow-x-auto px-3 py-2 fade-edges sm:mx-0 sm:mt-3 sm:mb-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:py-0"
	aria-label="Categorias"
>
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
				'shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium whitespace-nowrap transition-colors',
				isExtra(option.key) && 'sm:hidden',
				blinkAll && option.key === 'all' && 'blink',
				filter === option.key
					? 'border-indigo-600 bg-indigo-600 text-white'
					: 'border-gray-200 bg-white/80 text-gray-700 hover:bg-white'
			]}
		>
			{option.label} <span class="opacity-70">{option.count}</span>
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
