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
	}

	let { places, filter = $bindable(), mood = null, events = [] }: Props = $props();

	// Fechado mostra Todos, as ocasiões e os temas de evento; as categorias ficam no "+N filtros" para o cabeçalho não cobrir o mapa.
	const COLLAPSED_COUNT = 1 + Object.keys(OCCASIONS).length + Object.keys(EVENT_THEMES).length;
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
		].filter((option) => option.key === 'all' || option.key === filter || option.count > 0)
	);
	// No celular todos ficam numa faixa que desliza para o lado; no computador os extras esperam o "+N filtros".
	const isExtra = (key: PlaceFilter, index: number) => !expanded && index >= COLLAPSED_COUNT && key !== filter;
	const hiddenCount = $derived(options.filter((option, index) => isExtra(option.key, index)).length);
</script>

<nav
	class="-mx-3 mt-2 flex scrollbar-none gap-2 overflow-x-auto px-3 pb-0.5 fade-edges sm:mx-0 sm:mt-3 sm:flex-wrap sm:overflow-visible sm:px-0"
	aria-label="Categorias"
>
	{#each options as option, index (option.key)}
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
				isExtra(option.key, index) && 'sm:hidden',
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
