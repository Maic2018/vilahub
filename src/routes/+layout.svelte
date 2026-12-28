<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import SantaPeek from '$lib/components/SantaPeek.svelte';
	import MobileTabBar from '$lib/components/MobileTabBar.svelte';
	import InstallHint from '$lib/components/InstallHint.svelte';
	import { tabReset } from '$lib/components/tabReset.svelte';
	import { afterNavigate } from '$app/navigation';
	import { captureTaggedClick, initAnalytics, setSuperProperties, trackPageview } from '$lib/analytics/posthog';

	let { children } = $props();

	// Barra de baixo do app instalado nas páginas do portal (o mapa tem a dele, presa ao layout de tela cheia).
	const route = $derived(page.route.id ?? '');
	const tabBar = $derived(route.startsWith('/(portal)/'));
	const tabArea = $derived(page.params.area ?? page.data.place?.areaSlug ?? page.data.event?.area?.slug ?? null);

	// PostHog: uma página vista a cada navegação (inclusive a primeira), com a rota e o bairro.
	// O bairro também vai como propriedade fixa, para filtrar qualquer evento por ele.
	$effect(() => {
		initAnalytics();
	});
	afterNavigate(({ type, from }) => {
		const area = page.data.slug ?? tabArea ?? null;
		setSuperProperties({ area });
		trackPageview({
			route: page.route.id,
			area,
			navigation_type: type,
			previous_route: from?.route.id ?? null,
			place_id: page.data.place?.id,
			event_id: page.data.event?.id,
			place_type: page.params.tipo
		});
	});
</script>

<!-- Cliques em links e botões marcados com data-ph-event (WhatsApp, Como chegar, agenda...). Captura: conta antes de a página sair. -->
<svelte:document onclickcapture={(event) => captureTaggedClick(event.target)} />

<svelte:head>
	<link rel="icon" type="image/png" sizes="32x32" href="/favicon.png" />
	<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
	<meta name="theme-color" content="#7c3aed" />
	<!-- "Adicionar à tela inicial": abre em tela cheia, sem a barra do navegador (Android e iPhone). -->
	<link rel="manifest" href="/manifest.webmanifest" />
	<meta name="mobile-web-app-capable" content="yes" />
	<meta name="apple-mobile-web-app-capable" content="yes" />
	<meta name="apple-mobile-web-app-title" content="Mundalera" />
	<meta name="apple-mobile-web-app-status-bar-style" content="default" />
</svelte:head>

<!-- Aba da barra de baixo tocada: a página recomeça do zero. -->
{#key tabReset.count}
	{@render children()}
{/key}

{#if route.startsWith('/(portal)')}
	<InstallHint />
{/if}

{#if tabBar}
	<!-- Espaço no fim da página para a barra fixa não cobrir o conteúdo. -->
	<div aria-hidden="true" class="hidden h-[calc(4.25rem+env(safe-area-inset-bottom))] max-sm:app:block"></div>
	<div class="fixed inset-x-0 bottom-0 z-[1200] hidden max-sm:app:block">
		<MobileTabBar area={tabArea} />
	</div>
{/if}

<!-- Só nas páginas sem mapa: o mapa já tem os enfeites na caixa do topo, e a página do lugar tem o mapinha. -->
{#if page.route.id !== '/(portal)' && page.route.id !== '/(portal)/lugar/[slug]'}
	<SantaPeek />
{/if}
