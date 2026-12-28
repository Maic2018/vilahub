<script lang="ts">
	import PointingHand from './PointingHand.svelte';
	import { festiveSeason } from '$lib/utils/portal/moods';

	const season = festiveSeason(new Date());
</script>

<!-- Dedo da época (dicas de toque e de arrastar): Natal = punho de pelúcia branca e manga vermelha do Papai Noel;
     Réveillon = punho de camisa branca com abotoadura dourada e manga de smoking preta; fora de época, só a mão. -->
<span class="flex flex-col items-center">
	<PointingHand class="h-9 w-7" />
	{#if season === 'christmas'}
		<span class="-mt-1 h-2 w-6 rounded-full bg-white shadow-sm ring-1 ring-gray-200"></span>
		<span class="h-2.5 w-5 rounded-b-md bg-red-600"></span>
	{:else if season === 'newYear'}
		<span class="relative -mt-1 h-2 w-5 rounded-sm bg-white shadow-sm ring-1 ring-gray-300">
			<span class="absolute top-0.5 right-0.5 h-1 w-1 rounded-full bg-amber-400"></span>
		</span>
		<span class="h-2.5 w-6 rounded-b-md bg-gray-900"></span>
	{/if}
</span>
