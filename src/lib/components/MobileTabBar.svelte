<script lang="ts">
	import Art from '$lib/illustrations/Art.svelte';
	import ArtLabel from '$lib/illustrations/ArtLabel.svelte';
	import { page } from '$app/state';
	import { WHOLE_CITY_SLUG } from '$lib/utils/portal/areas';
	import { goto } from '$app/navigation';
	import { tabReset } from './tabReset.svelte';
	import { track, trackAttributes } from '$lib/analytics/posthog';

	// Barra de baixo no app instalado no celular (no navegador fica escondida), igual em todas as páginas do portal.
	// Mapa, Lugares e Mural levam sempre ao começo (BH toda, sem filtros), como as abas de um app.
	// `area` só serve ao +: no mapa, `onsuggest` abre o formulário ali mesmo; nas outras páginas, leva ao mapa do bairro com ele aberto.
	let { area: slug = null, onsuggest }: { area?: string | null; onsuggest?: () => void } = $props();
	const area = $derived(slug === WHOLE_CITY_SLUG ? null : slug);

	let moreOpen = $state(false);
	const route = $derived(page.route.id ?? '');
	const tabs = $derived([
		{ href: '/', icon: '🗺️', label: 'Mapa', tab: 'map' as const, current: route === '/(portal)' },
		{ href: '/lugares', icon: '📋', label: 'Lugares', tab: 'places' as const, current: route.startsWith('/(portal)/lugar') }
	]);

	// Mesmo já estando na página, a aba recomeça do zero: navega e depois monta a página de novo.
	function restart(event: MouseEvent, href: string, tab: 'map' | 'places' | 'mural') {
		track('tab_bar_clicked', { tab });
		if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
		event.preventDefault();
		moreOpen = false;
		goto(href).then(() => tabReset.count++);
	}
	const moreLinks = [
		{ href: '/sobre', label: 'ℹ️ Sobre o Mundalera' },
		{ href: '/contato', label: '💬 Fale conosco' }
	];
	const moreCurrent = $derived(moreLinks.some((link) => page.url.pathname === link.href));
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && (moreOpen = false)} />

{#if moreOpen}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="fixed inset-0 z-[1150] bg-gray-900/20 sm:hidden" onclick={() => (moreOpen = false)}></div>
	<div
		class="fixed right-3 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-[1250] w-52 overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5 sm:hidden"
	>
		{#each moreLinks as link (link.href)}
			<a href={link.href} onclick={() => (moreOpen = false)} class="block px-4 py-3 text-sm font-medium text-gray-800 hover:bg-gray-50"><ArtLabel label={link.label} /></a>
		{/each}
	</div>
{/if}

<nav
	aria-label="Navegação"
	class="z-[1200] hidden shrink-0 items-end justify-around border-t border-gray-200 bg-white px-1 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] max-sm:app:flex"
>
	{#each tabs as tab (tab.label)}
		<a href={tab.href} onclick={(event) => restart(event, tab.href, tab.tab)} aria-current={tab.current ? 'page' : undefined} class="tab">
			<span class="tab-icon"><Art emoji={tab.icon} class="block h-6 w-6" /></span>{tab.label}
		</a>
	{/each}
	{#if onsuggest}
		<button
			type="button"
			onclick={() => {
				moreOpen = false;
				track('tab_bar_clicked', { tab: 'suggest' });
				onsuggest();
			}}
			class="tab"
		>
			<span class="plus">+</span>Sugerir
		</button>
	{:else}
		<a href={area ? `/?area=${area}&sugerir=1` : '/?sugerir=1'} {...trackAttributes('tab_bar_clicked', { tab: 'suggest' })} class="tab"><span class="plus">+</span>Sugerir</a>
	{/if}
	<a href="/mural" onclick={(event) => restart(event, '/mural', 'mural')} aria-current={(route.startsWith('/(portal)/mural') || route.startsWith('/(portal)/evento')) ? 'page' : undefined} class="tab">
		<span class="tab-icon"><Art emoji="📅" class="block h-6 w-6" /></span>Mural
	</a>
	<button type="button" onclick={() => {
		moreOpen = !moreOpen;
		if (moreOpen) track('tab_bar_clicked', { tab: 'more' });
	}} aria-expanded={moreOpen} aria-current={moreCurrent ? 'page' : undefined} class="tab">
		<span class="tab-icon">☰</span>Mais
	</button>
</nav>

<style>
	.tab {
		display: flex;
		min-width: 3.5rem;
		flex-direction: column;
		align-items: center;
		font-size: 0.7rem;
		font-weight: 600;
		color: var(--color-gray-600);
	}

	.tab[aria-current='page'] {
		color: var(--color-indigo-700);
	}

	.tab-icon {
		font-size: 1.3rem;
		line-height: 1.6rem;
	}

	.plus {
		margin-top: -1.25rem;
		margin-bottom: 0.125rem;
		display: flex;
		height: 3rem;
		width: 3rem;
		align-items: center;
		justify-content: center;
		border-radius: 9999px;
		background: var(--color-magenta);
		font-size: 1.5rem;
		line-height: 1;
		font-weight: 700;
		color: white;
		box-shadow:
			0 0 0 4px white,
			0 10px 15px -3px rgb(0 0 0 / 0.15);
	}
</style>
