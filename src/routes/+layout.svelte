<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import SantaPeek from '$lib/components/SantaPeek.svelte';
	import MobileTabBar from '$lib/components/MobileTabBar.svelte';

	let { children } = $props();

	// Barra de baixo do celular nas páginas do portal (o mapa tem a dele, presa ao layout de tela cheia).
	const route = $derived(page.route.id ?? '');
	const tabBar = $derived(route.startsWith('/(portal)/'));
	const tabArea = $derived(page.params.area ?? page.data.place?.areaSlug ?? null);
</script>

<svelte:head>
	<link rel="icon" type="image/png" sizes="32x32" href="/favicon.png" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
	<meta name="theme-color" content="#7c3aed" />
</svelte:head>

{@render children()}

{#if tabBar}
	<!-- Espaço no fim da página para a barra fixa não cobrir o conteúdo. -->
	<div aria-hidden="true" class="h-[calc(4.25rem+env(safe-area-inset-bottom))] sm:hidden"></div>
	<div class="fixed inset-x-0 bottom-0 z-[1200] sm:hidden">
		<MobileTabBar area={tabArea} />
	</div>
{/if}

<!-- O mapa já tem touca e árvore de Natal na caixa do topo; nas outras páginas o Papai Noel espia do canto. -->
{#if page.route.id !== '/(portal)'}
	<SantaPeek />
{/if}
