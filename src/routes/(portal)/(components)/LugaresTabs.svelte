<script lang="ts">
	import ArtLabel from '$lib/illustrations/ArtLabel.svelte';
	// Duas formas de ver os lugares: por região (bairros e comunidades) ou por tipo (date, comércio...).
	let { current }: { current: 'region' | 'type' } = $props();

	const tabs = [
		{ key: 'region', href: '/lugares', label: '📍 Por região' },
		{ key: 'type', href: '/lugares/por-tipo', label: '🏷️ Por tipo' }
	] as const;
</script>

<nav aria-label="Ver lugares" class="grid grid-cols-2 gap-1 rounded-full bg-white p-1 shadow-sm ring-1 ring-gray-200">
	{#each tabs as tab (tab.key)}
		<a
			href={tab.href}
			aria-current={current === tab.key ? 'page' : undefined}
			class={[
				'rounded-full px-4 py-2 text-center text-sm font-semibold transition-colors',
				current === tab.key ? 'bg-gray-900 text-white' : 'text-gray-600 hover:bg-gray-100'
			]}
		>
			<ArtLabel label={tab.label} />
		</a>
	{/each}
</nav>
