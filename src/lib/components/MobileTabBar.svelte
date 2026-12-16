<script lang="ts">
	import { page } from '$app/state';
	import { WHOLE_CITY_SLUG } from '$lib/utils/portal/areas';
	import { areaPath, muralPath } from '$lib/utils/portal/seo';

	// Barra de baixo no app instalado no celular (no navegador fica escondida), igual em todas as páginas do portal. `area` mantém o bairro aberto nos links;
	// no mapa, `onsuggest` abre o formulário ali mesmo; nas outras páginas, o + leva ao mapa já com ele aberto.
	let { area: slug = null, onsuggest }: { area?: string | null; onsuggest?: () => void } = $props();
	// Páginas sem bairro (mural geral, Sobre...): os links voltam ao último bairro visto, não à BH toda.
	const LAST_AREA_KEY = 'mundalera:last-area';
	let lastArea = $state<string | null>(null);
	$effect(() => {
		try {
			if (slug) localStorage.setItem(LAST_AREA_KEY, slug);
			lastArea = slug ?? localStorage.getItem(LAST_AREA_KEY);
		} catch {
			lastArea = slug;
		}
	});
	// A cidade toda é o padrão do mapa: links sem bairro.
	const current = $derived(slug ?? lastArea);
	const area = $derived(current === WHOLE_CITY_SLUG ? null : current);

	let moreOpen = $state(false);
	const route = $derived(page.route.id ?? '');
	const mapHref = $derived(area ? `/?area=${area}` : '/');
	const tabs = $derived([
		{ href: mapHref, icon: '🗺️', label: 'Mapa', current: route === '/(portal)' },
		{ href: area ? areaPath(area) : '/lugares', icon: '📋', label: 'Lugares', current: route.startsWith('/(portal)/lugar') }
	]);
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
			<a href={link.href} onclick={() => (moreOpen = false)} class="block px-4 py-3 text-sm font-medium text-gray-800 hover:bg-gray-50">{link.label}</a>
		{/each}
	</div>
{/if}

<nav
	aria-label="Navegação"
	class="z-[1200] hidden shrink-0 items-end justify-around border-t border-gray-200 bg-white px-1 pt-1.5 pb-[max(0.4rem,env(safe-area-inset-bottom))] max-sm:app:flex"
>
	{#each tabs as tab (tab.label)}
		<a href={tab.href} aria-current={tab.current ? 'page' : undefined} class="tab">
			<span class="tab-icon">{tab.icon}</span>{tab.label}
		</a>
	{/each}
	{#if onsuggest}
		<button
			type="button"
			onclick={() => {
				moreOpen = false;
				onsuggest();
			}}
			class="tab"
		>
			<span class="plus">+</span>Sugerir
		</button>
	{:else}
		<a href="{mapHref}{area ? '&' : '?'}sugerir=1" class="tab"><span class="plus">+</span>Sugerir</a>
	{/if}
	<a href={area ? muralPath(area) : '/mural'} aria-current={(route.startsWith('/(portal)/mural') || route.startsWith('/(portal)/evento')) ? 'page' : undefined} class="tab">
		<span class="tab-icon">📅</span>Mural
	</a>
	<button type="button" onclick={() => (moreOpen = !moreOpen)} aria-expanded={moreOpen} aria-current={moreCurrent ? 'page' : undefined} class="tab">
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
