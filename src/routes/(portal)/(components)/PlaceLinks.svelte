<script lang="ts">
	import type { Place } from '$lib/types/portal/places';
	import { placePath } from '$lib/utils/portal/seo';

	let { places }: { places: Place[] } = $props();
</script>

<ul class="divide-y divide-gray-100 rounded-2xl bg-white shadow-sm">
	{#each places as place (place.id)}
		<li>
			<a href={placePath(place)} class="block px-4 py-3 hover:bg-gray-50">
				<span class="font-medium text-gray-900">{place.name}</span>
				{#if place.address}<span class="block text-sm text-gray-500">{place.address}</span>{/if}
			</a>
		</li>
	{/each}
</ul>
