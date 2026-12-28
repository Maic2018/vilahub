<script lang="ts">
	import PartyHat from './PartyHat.svelte';

	// hat: no Réveillon, o ícone usa um chapéu de festa (só na tela inicial).
	let { hat = false }: { hat?: boolean } = $props();
</script>

<!-- Assinatura da marca: pequena, mas sempre à vista no topo das páginas. Leva ao "Sobre", que explica o nome. -->
<a
	href="/sobre"
	aria-label="Mundalera: sobre o projeto"
	class="group inline-flex items-center gap-1.5 rounded-full py-0.5 pr-2 pl-0.5 text-sm transition-colors hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-indigo-600"
>
	<span class="relative shrink-0">
		<img src="/favicon.png" alt="" width="20" height="20" class="block h-5 w-5 rounded-md" />
		{#if hat}<PartyHat class="absolute -top-[17px] left-[1px] h-[22px] w-5" />{/if}
	</span>
	<span class="bg-gradient-to-r from-indigo-600 to-magenta bg-clip-text font-extrabold tracking-tight text-transparent">
		Mundalera
	</span>
</a>
