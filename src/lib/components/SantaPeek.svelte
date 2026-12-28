<script lang="ts">
	import { festiveSeason } from '$lib/utils/portal/moods';
	import YearsPassing from './newyear/YearsPassing.svelte';

	const season = festiveSeason(new Date());
</script>

<!-- Natal: Papai Noel espiando pela beirada direita da tela. Réveillon: o velhinho 2026 saindo e o bebê 2027 chegando. Só enfeite. -->
{#if season === 'newYear'}
	<YearsPassing />
{:else if season}
	<span
		aria-hidden="true"
		class="santa-peek pointer-events-none fixed right-0 bottom-24 z-[1100] text-4xl leading-none select-none sm:text-6xl"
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
