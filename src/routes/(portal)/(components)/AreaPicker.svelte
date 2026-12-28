<script lang="ts">
	import Art from '$lib/illustrations/Art.svelte';
	import { tick } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import type { AreaKind, AreaSummary } from '$lib/types/portal/areas';
	import { AREA_KINDS, WHOLE_CITY_NAME, WHOLE_CITY_SLUG } from '$lib/utils/portal/areas';
	import { normalizeText } from '$lib/utils/portal/places';

	interface Props {
		areas: AreaSummary[];
		/** Slug escolhido; WHOLE_CITY_SLUG = cidade toda. */
		value: string;
		onchoose: (slug: string) => void;
		/** Tamanho do título (o nome da área é o "cartaz" da página). */
		buttonClass?: string;
	}

	let { areas, value, onchoose, buttonClass = 'text-3xl sm:text-4xl' }: Props = $props();

	type Option = { slug: string; name: string; detail: string; kind: AreaKind | null };
	type Group = { key: string; label: string; color: string; options: Option[] };

	const id = $props.id();
	let open = $state(false);
	let query = $state('');
	let activeIndex = $state(0);
	// Grupos abertos (sanfona). Com busca digitada, todos abrem para mostrar os resultados.
	const expanded = new SvelteSet<string>();
	let root: HTMLDivElement;
	let button: HTMLButtonElement;
	let input = $state<HTMLInputElement>();

	const label = $derived(value === WHOLE_CITY_SLUG ? WHOLE_CITY_NAME : (areas.find((area) => area.slug === value)?.name ?? value));
	const searching = $derived(query.trim().length > 0);

	const toOption = (area: AreaSummary): Option => ({ slug: area.slug, name: area.name, detail: area.regional ?? 'Belo Horizonte', kind: area.kind });

	// Comunidades antes dos bairros (são o destaque do projeto); bairros, centenas, separados por regional.
	const groups = $derived.by((): Group[] => {
		const search = normalizeText(query.trim());
		const matches = (area: AreaSummary) =>
			!search || normalizeText(area.name).includes(search) || normalizeText(area.regional ?? '').includes(search);
		const found = areas.filter(matches);
		const byKind = (kind: AreaKind): Group => ({
			key: kind,
			label: AREA_KINDS[kind].plural,
			color: AREA_KINDS[kind].color,
			options: found.filter((area) => area.kind === kind).map(toOption)
		});
		// No OSM umas regionais vêm como "Regional Oeste", outras só "Barreiro": compara sem o prefixo.
		const OTHERS = 'Outros';
		const bairros = Map.groupBy(
			found.filter((area) => area.kind === 'bairro'),
			(area) => area.regional?.replace(/^Regional\s+/i, '') ?? OTHERS
		);
		const regionals = [...bairros]
			.sort(([a], [b]) => Number(a === OTHERS) - Number(b === OTHERS) || a.localeCompare(b, 'pt-BR'))
			.map(([regional, list]): Group => ({
				key: `bairro:${regional}`,
				label: `Bairros · ${regional}`,
				color: AREA_KINDS.bairro.color,
				options: list.map(toOption)
			}));
		return [byKind('aglomerado'), byKind('comunidade'), ...regionals].filter((group) => group.options.length);
	});

	const cityOption = $derived<Option | null>(
		!searching || normalizeText(WHOLE_CITY_NAME).includes(normalizeText(query.trim()))
			? { slug: WHOLE_CITY_SLUG, name: WHOLE_CITY_NAME, detail: 'Todos os bairros e comunidades', kind: null }
			: null
	);
	const isOpen = (group: Group) => searching || expanded.has(group.key);
	// Só as opções visíveis entram na navegação pelas setas.
	const options = $derived([...(cityOption ? [cityOption] : []), ...groups.filter(isOpen).flatMap((group) => group.options)]);
	const indexOf = (slug: string) => options.findIndex((option) => option.slug === slug);

	async function openList() {
		open = true;
		query = '';
		expanded.clear();
		// Abre o grupo da área atual; na cidade toda, o dos aglomerados.
		const current = groups.find((group) => group.options.some((option) => option.slug === value));
		expanded.add(current?.key ?? 'aglomerado');
		activeIndex = Math.max(indexOf(value), 0);
		await tick();
		input?.focus();
		scrollToActive();
	}

	const scrollToActive = () => document.getElementById(`${id}-${activeIndex}`)?.scrollIntoView({ block: 'nearest' });

	function toggle(group: Group) {
		const activeSlug = options[activeIndex]?.slug;
		if (expanded.has(group.key)) expanded.delete(group.key);
		else expanded.add(group.key);
		activeIndex = Math.max(activeSlug ? indexOf(activeSlug) : 0, 0);
	}

	function close({ returnFocus }: { returnFocus: boolean }) {
		open = false;
		if (returnFocus) button.focus();
	}

	function choose(option: Option) {
		close({ returnFocus: true });
		if (option.slug !== value) onchoose(option.slug);
	}

	function onInputKeydown(event: KeyboardEvent) {
		if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && options.length) {
			event.preventDefault();
			const step = event.key === 'ArrowDown' ? 1 : -1;
			activeIndex = (activeIndex + step + options.length) % options.length;
			scrollToActive();
		} else if (event.key === 'Enter') {
			event.preventDefault();
			if (options[activeIndex]) choose(options[activeIndex]);
		} else if (event.key === 'Escape') {
			// stopPropagation: o Esc da página fecharia também o painel de sugestão.
			event.stopPropagation();
			close({ returnFocus: true });
		}
	}
</script>

{#snippet optionRow(option: Option)}
	{@const index = indexOf(option.slug)}
	<!-- svelte-ignore a11y_click_events_have_key_events (teclado tratado no campo de busca) -->
	<li
		id="{id}-{index}"
		role="option"
		aria-selected={option.slug === value}
		onclick={() => choose(option)}
		onpointerenter={() => (activeIndex = index)}
		class={['flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2', index === activeIndex && 'bg-indigo-50']}
	>
		<span
			aria-hidden="true"
			class={[
				'flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-bold text-white',
				option.kind ? 'text-sm' : 'bg-gradient-to-br from-indigo-500 to-magenta text-base'
			]}
			style:background={option.kind ? AREA_KINDS[option.kind].color : undefined}
		>
			<!-- Cidade toda: o mapa (no fundo com as cores da marca); áreas: a inicial do nome. -->
			{option.kind && option.name.replace(/^(Vila|Aglomerado)\s+(d[aeo]s?\s+)?/i, '').charAt(0) }{#if !option.kind}<Art emoji="🗺️" class="h-6 w-6" />{/if}
		</span>
		<span class="min-w-0 flex-1">
			<span class="block truncate text-sm font-semibold text-gray-900">{option.name}</span>
			<span class="block truncate text-xs text-gray-500">{option.detail}</span>
		</span>
		{#if option.slug === value}
			<svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" class="h-5 w-5 shrink-0 text-indigo-600">
				<path
					fill-rule="evenodd"
					d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0l-3.5-3.5a1 1 0 1 1 1.4-1.4l2.8 2.79 6.8-6.79a1 1 0 0 1 1.4 0Z"
					clip-rule="evenodd"
				/>
			</svg>
		{/if}
	</li>
{/snippet}

<svelte:window onpointerdown={(event) => open && !root.contains(event.target as Node) && close({ returnFocus: false })} />

<!-- Tab passa pelos títulos dos grupos; só fecha quando o foco sai do seletor. -->
<div
	class="relative"
	bind:this={root}
	onfocusout={(event) => open && !root.contains(event.relatedTarget as Node | null) && close({ returnFocus: false })}
>
	<button
		bind:this={button}
		type="button"
		aria-haspopup="dialog"
		aria-expanded={open}
		aria-label="Região: {label}. Trocar bairro ou comunidade"
		onclick={() => (open ? close({ returnFocus: false }) : openList())}
		class={[
			'group -ml-2 flex max-w-full items-center gap-1.5 rounded-xl px-2 py-0.5 text-left font-poster text-gray-900 transition-colors hover:bg-gray-100 focus-visible:outline-2 focus-visible:outline-indigo-600',
			buttonClass
		]}
	>
		<!-- Nome curto ("Toda BH") não quebra; os compridos quebram em linhas. -->
		<span class={['min-w-0', label.length <= 12 && 'whitespace-nowrap']}>{label}</span>
		<!-- Seta em destaque (círculo colorido; no computador, com "Trocar"): mostra que o nome abre a lista de áreas.
		     No celular (sem "Trocar"), a seta ganha um brilho neon rosa piscando, para chamar o toque. -->
		<span
			aria-hidden="true"
			class="neon-arrow flex shrink-0 items-center gap-1 rounded-full bg-indigo-50 p-1 font-sans text-sm font-semibold text-indigo-700 ring-1 ring-indigo-200 transition-colors group-hover:bg-indigo-100 sm:py-1 sm:pr-2.5 sm:pl-3"
		>
			<span class="max-sm:hidden">Trocar</span>
		<svg
			aria-hidden="true"
			viewBox="0 0 20 20"
			fill="currentColor"
			class={['h-5 w-5 shrink-0 transition-transform', open && 'rotate-180']}
		>
			<path
				fill-rule="evenodd"
				d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
				clip-rule="evenodd"
			/>
		</svg>
		</span>
	</button>

	{#if open}
		<!-- O foco fica no campo de busca: sem isso, clicar numa opção tirava o foco do painel, ele fechava
		     no focusout e o clique nunca chegava na opção. -->
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			onmousedown={(event) => event.target !== input && event.preventDefault()}
			class="absolute top-full left-0 z-[1300] mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl bg-white p-1.5 shadow-xl ring-1 ring-black/5"
		>
			<input
				bind:this={input}
				bind:value={query}
				oninput={() => (activeIndex = 0)}
				onkeydown={onInputKeydown}
				type="search"
				role="combobox"
				aria-expanded="true"
				aria-controls="{id}-list"
				aria-activedescendant={options.length ? `${id}-${activeIndex}` : undefined}
				aria-autocomplete="list"
				aria-label="Buscar bairro ou comunidade"
				placeholder="Buscar bairro ou comunidade"
				class="mb-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-sm focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none"
			/>
			<div id="{id}-list" role="listbox" aria-label="Bairros e comunidades" class="max-h-96 overflow-y-auto">
				{#if cityOption}
					<ul role="presentation">{@render optionRow(cityOption)}</ul>
				{/if}
				{#each groups as group (group.key)}
					<div role="group" aria-labelledby="{id}-{group.key}-label">
						<button
							type="button"
							aria-expanded={isOpen(group)}
							disabled={searching}
							onclick={() => toggle(group)}
							class="mt-1 flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left hover:bg-gray-50 disabled:cursor-default disabled:hover:bg-transparent"
						>
							<span id="{id}-{group.key}-label" class="text-xs font-bold" style:color={group.color}>
								{group.label} <span class="font-normal text-gray-400">{group.options.length}</span>
							</span>
							{#if !searching}
								<span aria-hidden="true" class={['text-gray-400 transition-transform', isOpen(group) && 'rotate-180']}>▾</span>
							{/if}
						</button>
						{#if isOpen(group)}
							<ul role="presentation" class="space-y-0.5">
								{#each group.options as option (option.slug)}
									{@render optionRow(option)}
								{/each}
							</ul>
						{/if}
					</div>
				{/each}
				{#if !cityOption && !groups.length}
					<p class="px-3 py-2 text-sm text-gray-500">Nada encontrado.</p>
				{/if}
			</div>
		</div>
	{/if}
</div>

<style>
	/* Brilho neon piscando em volta da seta no celular (abaixo de sm = 640px). */
	@media (max-width: 639.98px) {
		.neon-arrow {
			animation: neon-blink 1.6s ease-in-out infinite;
		}
	}
	@media (max-width: 639.98px) and (prefers-reduced-motion: reduce) {
		.neon-arrow {
			animation: none;
			box-shadow: 0 0 8px rgb(217 70 239 / 0.8);
		}
	}
	@keyframes neon-blink {
		0%,
		100% {
			box-shadow: 0 0 0 rgb(217 70 239 / 0);
		}
		50% {
			box-shadow:
				0 0 6px rgb(240 171 252 / 1),
				0 0 14px rgb(217 70 239 / 0.9),
				0 0 26px rgb(217 70 239 / 0.6);
		}
	}
</style>
