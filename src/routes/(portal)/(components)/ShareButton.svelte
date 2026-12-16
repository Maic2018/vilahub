<script lang="ts">
	import { whatsappShareUrl } from '$lib/utils/portal/share';

	interface Props {
		title: string;
		/** Mensagem completa, já com o link. */
		text: string;
		class?: string;
	}

	let { title, text, class: className = '' }: Props = $props();

	let menuOpen = $state(false);
	let copied = $state(false);

	// Celular: a tela de compartilhar do aparelho (WhatsApp, Instagram, Telegram...). Sem ela, o menu com WhatsApp e copiar.
	async function share() {
		if (navigator.share) {
			try {
				await navigator.share({ title, text });
				return;
			} catch (error) {
				if ((error as Error).name === 'AbortError') return; // A pessoa fechou a tela de compartilhar.
			}
		}
		menuOpen = !menuOpen;
	}

	async function copy() {
		try {
			await navigator.clipboard.writeText(text);
			copied = true;
			setTimeout(() => {
				copied = false;
				menuOpen = false;
			}, 1500);
		} catch {
			window.prompt('Copie a mensagem:', text);
		}
	}
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && (menuOpen = false)} />

<!-- Só no celular (navegador ou app instalado): é lá que se manda para o WhatsApp. -->
<span class="shrink-0 sm:hidden">
	<button type="button" onclick={share} aria-expanded={menuOpen} class={className}>📤 Compartilhar</button>
	{#if menuOpen}
		<!-- Sem a tela de compartilhar do aparelho: menu que sobe de baixo (fixo, para não ser cortado por listas que rolam). -->
		<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
		<div class="fixed inset-0 z-[1300] bg-gray-900/30" onclick={() => (menuOpen = false)}></div>
		<div
			class="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-[1310] overflow-hidden rounded-2xl bg-white text-base font-semibold shadow-2xl"
		>
			<p class="border-b border-gray-100 px-4 py-3 text-sm font-medium text-gray-500">Compartilhar “{title}”</p>
			<a href={whatsappShareUrl(text)} target="_blank" rel="noopener" onclick={() => (menuOpen = false)} class="flex items-center gap-3 px-4 py-3.5 text-gray-800 active:bg-gray-50">
				<span class="flex h-8 w-8 items-center justify-center rounded-full bg-[#25d366] text-white">💬</span> Enviar no WhatsApp
			</a>
			<button type="button" onclick={copy} class="flex w-full items-center gap-3 border-t border-gray-100 px-4 py-3.5 text-left text-gray-800 active:bg-gray-50">
				<span class="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100">{copied ? '✅' : '📋'}</span>
				{copied ? 'Mensagem copiada!' : 'Copiar mensagem'}
			</button>
		</div>
	{/if}
</span>
