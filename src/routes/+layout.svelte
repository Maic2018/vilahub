<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import SantaPeek from '$lib/components/SantaPeek.svelte';

	let { children } = $props();
</script>

<svelte:head>
	<link rel="icon" type="image/png" sizes="32x32" href="/favicon.png" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
	<meta name="theme-color" content="#7c3aed" />
</svelte:head>

{@render children()}

<!-- O mapa já tem touca e árvore de Natal na caixa do topo; nas outras páginas o Papai Noel espia do canto. -->
{#if page.route.id !== '/(portal)'}
	<SantaPeek />
{/if}
