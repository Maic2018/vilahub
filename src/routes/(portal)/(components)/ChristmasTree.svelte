<script lang="ts">
	import Art from '$lib/illustrations/Art.svelte';
	import type { Snippet } from 'svelte';

	/** Sem children: a arvorezinha 🎄. Com children (as taças do Réveillon): o desenho no mesmo canto, piscando e sacudindo igual. */
	let { children }: { children?: Snippet } = $props();
</script>

<!-- Enfeite da época no canto de baixo, dentro da caixa do topo (atrás do conteúdo). Só enfeite. -->
<span
	aria-hidden="true"
	class="tree pointer-events-none absolute top-14 right-4 -z-10 text-3xl leading-none select-none max-sm:app:top-3 max-sm:app:right-3 sm:top-auto sm:right-4 sm:bottom-3 sm:text-4xl"
	>{#if children}<span class="block h-10 w-10 sm:h-12 sm:w-12">{@render children()}</span>{:else}<Art emoji="🎄" class="block h-10 w-10 sm:h-12 sm:w-12" />{/if}</span
>

<style>
	/* Pisca como pisca-pisca e de vez em quando dá uma sacudidinha. */
	.tree {
		transform-origin: 50% 100%;
		animation:
			tree-lights 1.6s ease-in-out infinite alternate,
			tree-wiggle 5s ease-in-out infinite;
	}

	@keyframes tree-lights {
		from {
			filter: drop-shadow(0 0 0 rgb(247 201 72 / 0));
		}
		to {
			filter: drop-shadow(0 0 6px rgb(247 201 72 / 0.9));
		}
	}

	@keyframes tree-wiggle {
		0%,
		80%,
		100% {
			transform: rotate(0deg);
		}
		84% {
			transform: rotate(-8deg);
		}
		88% {
			transform: rotate(7deg);
		}
		92% {
			transform: rotate(-4deg);
		}
		96% {
			transform: rotate(2deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.tree {
			animation: none;
		}
	}
</style>
