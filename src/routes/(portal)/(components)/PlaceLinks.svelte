<script lang="ts">
	import type { Place } from '$lib/types/portal/places';
	import { CATEGORIES } from '$lib/utils/portal/places';
	import { placePath } from '$lib/utils/portal/seo';

	interface Props {
		places: Place[];
		/** Resultado de busca: mostra também a categoria e o bairro de cada lugar. */
		withContext?: boolean;
		/** Lista já agrupada por bairro: mostra só a categoria. */
		withCategory?: boolean;
	}

	let { places, withContext = false, withCategory = false }: Props = $props();
</script>

<ul class="divide-y divide-gray-100 rounded-2xl bg-white shadow-sm">
	{#each places as place (place.id)}
		<li>
			<a href={placePath(place)} class="block px-4 py-3 hover:bg-gray-50">
				<span class="font-medium text-gray-900">{place.name}</span>
				{#if withContext}
					<span class="block text-sm" style:color={CATEGORIES[place.category].color}>
						{CATEGORIES[place.category].emoji}
						{CATEGORIES[place.category].label}{#if place.community ?? place.neighborhood}<span class="text-gray-500">, {place.community ?? place.neighborhood}</span>{/if}
					</span>
				{/if}
				{#if place.address}<span class="block text-sm text-gray-500">{place.address}</span>{/if}
			</a>
		</li>
	{/each}
</ul>
