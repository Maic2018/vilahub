<script lang="ts">
	import { isChristmasSeason } from '$lib/utils/portal/moods';

	const christmas = isChristmasSeason(new Date());
</script>

<!-- Papai Noel espiando pela beirada direita da tela na época de Natal. Só enfeite: não recebe cliques nem é lido. -->
{#if christmas}
	<span
		aria-hidden="true"
		class="santa-peek pointer-events-none fixed right-0 bottom-6 z-[1100] text-4xl leading-none select-none sm:bottom-24 sm:text-6xl"
		>🎅</span
	>
{/if}

<style>
	.santa-peek {
		transform: translateX(38%) rotate(-28deg);
		animation: santa-peek 7s ease-in-out infinite;
	}

	/* De vez em quando ele chega um pouquinho mais para fora, como quem dá uma espiada. */
	@keyframes santa-peek {
		0%,
		70%,
		100% {
			transform: translateX(38%) rotate(-28deg);
		}
		78%,
		90% {
			transform: translateX(14%) rotate(-18deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.santa-peek {
			animation: none;
		}
	}
</style>
