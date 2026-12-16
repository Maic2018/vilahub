<script lang="ts">
	import type { PageProps } from './$types';
	import TypePlaces from '../../../(components)/TypePlaces.svelte';

	let { data }: PageProps = $props();
</script>

<TypePlaces type={data.type} places={data.places} counts={data.counts} area={data.area} />
