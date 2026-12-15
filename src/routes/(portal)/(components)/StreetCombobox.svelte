<script lang="ts">
	import type { Street } from '$lib/types/portal/streets';
	import { STREET_MAX_LENGTH } from '$lib/utils/portal/address';
	import { normalizeText } from '$lib/utils/portal/places';

	interface Props {
		/** Ruas do bairro, sempre disponíveis sem ir ao servidor. */
		streets: Street[];
		value: string;
		onselect?: (street: Street) => void;
		label: string;
		placeholder?: string;
		required?: boolean;
		inputClass: string;
	}

	let { streets, value = $bindable(), onselect, label, placeholder, required = false, inputClass }: Props = $props();

	const MAX_OPTIONS = 12;
	const MIN_CITY_SEARCH_LENGTH = 3;
	const SEARCH_DELAY_MS = 250;

	const id = $props.id();
	let open = $state(false);
	let activeIndex = $state(-1);
	let cityResults = $state<Street[]>([]);

	const query = $derived(normalizeText(value.trim()));
	const options = $derived.by(() => {
		const local = streets.filter((street) => normalizeText(street.name).includes(query));
		const localNames = new Set(local.map((street) => street.name));
		return [...local, ...cityResults.filter((street) => !localNames.has(street.name))].slice(0, MAX_OPTIONS);
	});

	// Busca na cidade inteira com atraso, para não chamar a API a cada tecla.
	$effect(() => {
		const search = query;
		if (search.length < MIN_CITY_SEARCH_LENGTH) {
			cityResults = [];
			return;
		}
		const controller = new AbortController();
		const timer = setTimeout(async () => {
			try {
				const response = await fetch(`/api/portal/streets?${new URLSearchParams({ q: search })}`, {
					signal: controller.signal
				});
				if (response.ok) cityResults = await response.json();
			} catch {
				// Busca cancelada ou sem conexão: ficam só as ruas do bairro.
			}
		}, SEARCH_DELAY_MS);
		return () => {
			clearTimeout(timer);
			controller.abort();
		};
	});

	function choose(street: Street) {
		value = street.name;
		open = false;
		activeIndex = -1;
		onselect?.(street);
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
			event.preventDefault();
			open = true;
			const step = event.key === 'ArrowDown' ? 1 : -1;
			activeIndex = (activeIndex + step + options.length) % Math.max(options.length, 1);
		} else if (event.key === 'Enter' && open && options[activeIndex]) {
			event.preventDefault();
			choose(options[activeIndex]);
		} else if (event.key === 'Escape' && open) {
			event.stopPropagation();
			open = false;
		}
	}
</script>

<div class="relative">
	<input
		type="search"
		role="combobox"
		aria-label={label}
		aria-expanded={open && options.length > 0}
		aria-controls="{id}-list"
		aria-autocomplete="list"
		aria-activedescendant={activeIndex >= 0 ? `${id}-${activeIndex}` : undefined}
		autocomplete="off"
		bind:value
		{placeholder}
		{required}
		maxlength={STREET_MAX_LENGTH}
		class={inputClass}
		oninput={() => {
			open = true;
			activeIndex = -1;
		}}
		onfocus={() => (open = true)}
		onblur={() => (open = false)}
		{onkeydown}
	/>

	{#if open && options.length > 0}
		<ul
			id="{id}-list"
			role="listbox"
			aria-label={label}
			class="absolute top-full right-0 left-0 z-[1200] mt-1 max-h-64 overflow-y-auto rounded-xl border border-gray-200 bg-white py-1 text-sm shadow-lg"
		>
			{#each options as street, index (street.name)}
				<!-- mousedown com preventDefault: escolhe antes do blur do campo fechar a lista. -->
				<li
					id="{id}-{index}"
					role="option"
					aria-selected={index === activeIndex}
					class={['cursor-pointer px-3 py-1.5', index === activeIndex ? 'bg-indigo-50' : 'hover:bg-gray-50']}
					onmousedown={(event) => {
						event.preventDefault();
						choose(street);
					}}
				>
					<span class="block text-gray-900">{street.name}</span>
					<span class={['block text-xs', street.neighborhood ? 'text-indigo-600' : 'text-gray-400']}>
						{street.neighborhood ?? 'outro bairro'}
					</span>
				</li>
			{/each}
		</ul>
	{/if}
</div>
