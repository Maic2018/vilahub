<script lang="ts">
	import { onMount } from 'svelte';

	// Fogos e confete ao abrir o site na época do Réveillon: uma vez por visita (sessão), ~8 s, sem receber cliques.
	const COLORS = ['#facc15', '#f472b6', '#22d3ee', '#a78bfa', '#fb923c', '#ffffff'];
	const RAYS = 14;
	let show = $state(false);

	// Posições fixas (em % da tela) para os estouros não caírem em cima um do outro.
	const bursts = [
		{ x: 72, y: 18, size: 190, delay: 0.2, color: 0 },
		{ x: 88, y: 40, size: 140, delay: 1.1, color: 1 },
		{ x: 58, y: 34, size: 120, delay: 2.0, color: 2 },
		{ x: 80, y: 62, size: 170, delay: 2.8, color: 3 },
		{ x: 22, y: 70, size: 150, delay: 3.6, color: 4 },
		{ x: 66, y: 76, size: 130, delay: 4.5, color: 0 },
		{ x: 40, y: 58, size: 180, delay: 5.3, color: 1 },
		{ x: 90, y: 16, size: 120, delay: 6.1, color: 2 }
	];
	const confetti = Array.from({ length: 48 }, (_, index) => ({
		left: (index * 37) % 100,
		delay: (index % 12) * 0.25,
		duration: 3.5 + ((index * 7) % 10) / 4,
		color: COLORS[index % COLORS.length],
		wide: index % 3 === 0
	}));

	onMount(() => {
		if (sessionStorage.getItem('fogos-vistos')) return;
		sessionStorage.setItem('fogos-vistos', '1');
		show = true;
		const timer = setTimeout(() => (show = false), 9_000);
		return () => clearTimeout(timer);
	});
</script>

{#if show}
	<div aria-hidden="true" class="fireworks pointer-events-none fixed inset-0 z-[1050] overflow-hidden">
		{#each bursts as burst, index (index)}
			<svg
				viewBox="-50 -50 100 100"
				class="burst absolute"
				style:left="{burst.x}%"
				style:top="{burst.y}%"
				style:width="{burst.size}px"
				style:height="{burst.size}px"
				style:--delay="{burst.delay}s"
			>
				<g stroke={COLORS[burst.color]} stroke-width="2.2" stroke-linecap="round">
					{#each Array.from({ length: RAYS }, (_, ray) => (ray * 360) / RAYS) as angle (angle)}
						<line x1="0" y1="-10" x2="0" y2="-38" transform="rotate({angle})" />
						<circle cx="0" cy="-44" r="2.4" fill={COLORS[(burst.color + 2) % COLORS.length]} stroke="none" transform="rotate({angle + 180 / RAYS})" />
					{/each}
				</g>
				<circle r="5" fill="#fff" class="core" />
			</svg>
		{/each}
		{#each confetti as piece, index (index)}
			<span
				class="confetti absolute -top-4 block rounded-sm"
				style:left="{piece.left}%"
				style:width={piece.wide ? '10px' : '6px'}
				style:height={piece.wide ? '5px' : '10px'}
				style:background={piece.color}
				style:--delay="{piece.delay}s"
				style:--duration="{piece.duration}s"
			></span>
		{/each}
	</div>
{/if}

<style>
	.burst {
		transform: translate(-50%, -50%) scale(0.1);
		opacity: 0;
		animation: burst 1.7s cubic-bezier(0.2, 0.7, 0.3, 1) var(--delay) 1 both;
		filter: drop-shadow(0 0 6px rgb(255 255 255 / 0.6));
	}

	@keyframes burst {
		0% {
			transform: translate(-50%, -50%) scale(0.1);
			opacity: 0;
		}
		12% {
			opacity: 1;
		}
		70% {
			opacity: 0.95;
		}
		100% {
			transform: translate(-50%, -50%) scale(1) translateY(6px);
			opacity: 0;
		}
	}

	.confetti {
		animation: fall var(--duration) linear var(--delay) both;
	}

	@keyframes fall {
		from {
			transform: translateY(0) rotate(0deg);
		}
		to {
			transform: translateY(105vh) rotate(720deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.fireworks {
			display: none;
		}
	}
</style>
