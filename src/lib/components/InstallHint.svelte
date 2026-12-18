<script lang="ts">
	import { fly } from 'svelte/transition';
	import { track } from '$lib/analytics/posthog';

	// iPhone não oferece "instalar" sozinho: uma dica discreta ensina o caminho pelo botão de compartilhar.
	// Só no iPhone, fora do app instalado, uma vez por visita; o × esconde de vez.
	const DISMISSED_KEY = 'mundalera:install-hint-dismissed';
	const SHOWN_KEY = 'mundalera:install-hint-shown';
	const SHOW_AFTER_MS = 12_000; // depois da dica de arrastar os filtros do mapa
	const HIDE_AFTER_MS = 20_000;

	let visible = $state(false);
	// Tocou no cartão: abre o passo a passo (o Safari não deixa o site abrir o "Adicionar" sozinho).
	let guide = $state(false);

	$effect(() => {
		const iPhone = /iPhone|iPod/.test(navigator.userAgent);
		const installed = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone;
		try {
			if (!iPhone || installed || localStorage.getItem(DISMISSED_KEY) || sessionStorage.getItem(SHOWN_KEY)) return;
		} catch {
			return;
		}
		const show = setTimeout(() => {
			visible = true;
			sessionStorage.setItem(SHOWN_KEY, '1');
			track('install_hint_shown');
		}, SHOW_AFTER_MS);
		const hide = setTimeout(() => !guide && (visible = false), SHOW_AFTER_MS + HIDE_AFTER_MS);
		return () => {
			clearTimeout(show);
			clearTimeout(hide);
		};
	});

	function dismiss() {
		track('install_hint_dismissed', { from: guide ? 'guide' : 'card' });
		visible = false;
		guide = false;
		try {
			localStorage.setItem(DISMISSED_KEY, '1');
		} catch {
			// Sem armazenamento: só fecha agora.
		}
	}
</script>

{#snippet shareIcon(size: string)}
	<svg viewBox="0 0 24 24" aria-label="Compartilhar" class="inline {size} -translate-y-0.5 text-blue-500" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
		<path d="M12 3v12M8 7l4-4 4 4" /><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" />
	</svg>
{/snippet}

{#if visible && !guide}
	<div
		transition:fly={{ y: 24, duration: 250 }}
		class="fixed inset-x-3 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-[1300] flex items-center rounded-2xl bg-white text-sm shadow-2xl ring-1 ring-black/5 sm:hidden"
	>
		<button type="button" onclick={() => {
			guide = true;
			track('install_hint_guide_opened');
		}} class="flex min-w-0 flex-1 items-center gap-3 rounded-2xl p-3 pr-1 text-left active:bg-gray-50">
			<img src="/icon-192.png" alt="" class="size-10 shrink-0 rounded-xl" />
			<span class="min-w-0 flex-1 leading-snug text-gray-700">
				<strong class="block text-gray-900">Tenha o Mundalera na tela inicial</strong>
				Toque em {@render shareIcon('size-4')} e depois em <b>Adicionar à Tela de Início</b>.
				<span class="mt-0.5 block font-semibold text-violet-700">Ver como fazer</span>
			</span>
		</button>
		<button type="button" onclick={dismiss} aria-label="Fechar dica" class="mr-2 grid size-8 shrink-0 place-items-center rounded-full text-lg text-gray-400 hover:bg-gray-100">×</button>
	</div>
{/if}

{#if visible && guide}
	<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
	<div class="fixed inset-0 z-[1300] bg-gray-900/30 sm:hidden" onclick={() => (visible = false)}></div>
	<div
		transition:fly={{ y: 40, duration: 250 }}
		role="dialog"
		aria-label="Como instalar o Mundalera"
		class="fixed inset-x-0 bottom-0 z-[1310] rounded-t-3xl bg-white px-5 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl sm:hidden"
	>
		<div class="flex items-center gap-3">
			<img src="/icon-192.png" alt="" class="size-12 rounded-xl" />
			<div class="min-w-0 flex-1">
				<p class="font-poster text-lg leading-tight text-gray-900">Mundalera na tela inicial</p>
				<p class="text-sm text-gray-500">Abre como app, em tela cheia.</p>
			</div>
			<button type="button" onclick={() => (visible = false)} aria-label="Fechar" class="grid size-9 place-items-center rounded-full text-xl text-gray-400 hover:bg-gray-100">×</button>
		</div>
		<ol class="mt-5 space-y-4 text-[0.95rem] text-gray-700">
			<li class="flex gap-3">
				<span class="grid size-7 shrink-0 place-items-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">1</span>
				<span>Toque no botão Compartilhar {@render shareIcon('size-5')} na barra do Safari (embaixo da tela ou ao lado do endereço).</span>
			</li>
			<li class="flex gap-3">
				<span class="grid size-7 shrink-0 place-items-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">2</span>
				<span>Role a lista e toque em <b>Adicionar à Tela de Início</b> <span class="inline-grid size-5 -translate-y-0.5 place-items-center rounded border border-gray-400 text-xs leading-none">+</span>.</span>
			</li>
			<li class="flex gap-3">
				<span class="grid size-7 shrink-0 place-items-center rounded-full bg-violet-100 text-sm font-bold text-violet-700">3</span>
				<span>Toque em <b>Adicionar</b>, no canto de cima. Pronto: o ícone do Mundalera aparece junto dos seus apps.</span>
			</li>
		</ol>
		<button type="button" onclick={dismiss} class="mt-5 w-full rounded-full bg-gray-100 py-2.5 text-sm font-semibold text-gray-600">Não mostrar mais</button>
	</div>
{/if}
