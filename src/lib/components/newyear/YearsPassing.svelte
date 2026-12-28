<!--
	Passagem de ano no canto direito da tela: o vovô 2026 aparece, dá tchau e vai embora andando para o canto (a beirada
	da tela, que corta o que passa dela); aí o bebê 2027 sai engatinhando do canto, vai até onde o vovô estava e some.
	E de novo, em loop. Só enfeite: não recebe cliques nem é lido.
-->
<script lang="ts">
	import { page } from '$app/state';

	// Em Lugares o link "Mapa" fica ao lado do título: no celular eles sobem para o canto de cima, acima do link.
	const raised = $derived((page.route.id ?? '').startsWith('/(portal)/lugares'));
</script>

<span class={['years', raised && 'raised']} aria-hidden="true">
	<!-- Velhinho 2026: careca, barba branca, óculos, bengala e faixa dourada. Olha para a esquerda (para a tela). -->
	<span class="actor old">
		<span class="facing old-facing">
			<svg viewBox="0 0 64 96" class="walk h-full w-full overflow-visible">
				<path d="M13 58c-2-4 1-8 5-7" fill="none" stroke="#78350f" stroke-width="3" stroke-linecap="round" />
				<path d="M13 58l-2 34" stroke="#78350f" stroke-width="3" stroke-linecap="round" />
				<path d="M21 46q11-7 24 0l5 42H16z" fill="#a78bfa" stroke="#4c1d95" stroke-width="2.5" stroke-linejoin="round" />
				<path d="M39 43l9 5-25 32-9-5z" fill="#facc15" stroke="#a16207" stroke-width="2" stroke-linejoin="round" />
				<g class="unflip old-facing"><text x="31" y="65" transform="rotate(-52 31 62)" text-anchor="middle" font-size="9" font-weight="900" font-family="system-ui, sans-serif" fill="#78350f">2026</text></g>
				<ellipse cx="22" cy="90" rx="7" ry="3.5" fill="#78350f" />
				<ellipse cx="40" cy="90" rx="7" ry="3.5" fill="#78350f" />
				<path d="M25 50l-9 9" stroke="#4c1d95" stroke-width="8" stroke-linecap="round" />
				<path d="M25 50l-9 9" stroke="#a78bfa" stroke-width="5" stroke-linecap="round" />
				<circle cx="15" cy="59" r="3.5" fill="#fcd9b6" stroke="#9a3412" stroke-width="1.5" />
				<!-- Braço que dá tchau. -->
				<g class="wave">
					<path d="M42 50l6-12" stroke="#4c1d95" stroke-width="8" stroke-linecap="round" />
					<path d="M42 50l6-12" stroke="#a78bfa" stroke-width="5" stroke-linecap="round" />
					<circle cx="49" cy="36" r="3.5" fill="#fcd9b6" stroke="#9a3412" stroke-width="1.5" />
				</g>
				<circle cx="32" cy="26" r="13" fill="#fcd9b6" stroke="#9a3412" stroke-width="2.5" />
				<path d="M19 24c-3 0-4 6 0 8M45 24c3 0 4 6 0 8" fill="#fff" stroke="#94a3b8" stroke-width="1.5" />
				<path d="M21 29q11 26 22 0q-5 4-11 4t-11-4z" fill="#fff" stroke="#94a3b8" stroke-width="1.8" stroke-linejoin="round" />
				<path d="M27 33q5 3 10 0" fill="none" stroke="#94a3b8" stroke-width="1.5" stroke-linecap="round" />
				<circle cx="27" cy="23" r="3.6" fill="#fff" fill-opacity=".5" stroke="#1f2937" stroke-width="1.6" />
				<circle cx="37" cy="23" r="3.6" fill="#fff" fill-opacity=".5" stroke="#1f2937" stroke-width="1.6" />
				<path d="M30.6 23h2.8" stroke="#1f2937" stroke-width="1.6" />
				<circle cx="27" cy="23.5" r="1.1" fill="#1f2937" />
				<circle cx="37" cy="23.5" r="1.1" fill="#1f2937" />
				<path d="M24 16q8-6 16 0" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2.5" stroke-linecap="round" />
			</svg>
		</span>
	</span>

	<!-- Bebê 2027: de fralda, chapeuzinho de festa e faixa dourada, engatinhando. Desenhado olhando para a direita e virado para a esquerda (para a tela). -->
	<span class="actor baby">
		<span class="facing baby-facing">
			<svg viewBox="0 0 96 64" class="crawl h-full w-full overflow-visible">
				<g class="limbs-back">
					<path d="M26 44l-4 14h-6" fill="none" stroke="#9a3412" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />
					<path d="M26 44l-4 14h-6" fill="none" stroke="#fcd9b6" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
					<path d="M56 44l2 14" stroke="#9a3412" stroke-width="9" stroke-linecap="round" />
					<path d="M56 44l2 14" stroke="#fcd9b6" stroke-width="6" stroke-linecap="round" />
				</g>
				<ellipse cx="44" cy="38" rx="20" ry="12" fill="#fcd9b6" stroke="#9a3412" stroke-width="2.5" />
				<path d="M18 32a12 12 0 0 1 14-6v24a12 12 0 0 1-14-6z" fill="#fff" stroke="#94a3b8" stroke-width="2.5" stroke-linejoin="round" />
				<rect x="29" y="32" width="32" height="11" rx="2" fill="#facc15" stroke="#a16207" stroke-width="2" />
				<g class="unflip baby-text"><text x="45" y="41.2" text-anchor="middle" font-size="10" font-weight="900" font-family="system-ui, sans-serif" fill="#78350f">2027</text></g>
				<g class="limbs-front">
					<path d="M32 46l-2 12h-5" fill="none" stroke="#9a3412" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" />
					<path d="M32 46l-2 12h-5" fill="none" stroke="#fcd9b6" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" />
					<path d="M60 42l6 16" stroke="#9a3412" stroke-width="9" stroke-linecap="round" />
					<path d="M60 42l6 16" stroke="#fcd9b6" stroke-width="6" stroke-linecap="round" />
				</g>
				<circle cx="72" cy="27" r="15" fill="#fcd9b6" stroke="#9a3412" stroke-width="2.5" />
				<path d="M68 12q4-5 8 0q-4-2-8 0" fill="#fcd9b6" stroke="#9a3412" stroke-width="1.5" />
				<path d="M62 14l5-14 9 12z" fill="#ec4899" stroke="#9d174d" stroke-width="2" stroke-linejoin="round" />
				<path d="M64.5 8l7 1.5M63 12l9 1" stroke="#facc15" stroke-width="2" stroke-linecap="round" />
				<circle cx="67" cy="0" r="3" fill="#facc15" stroke="#a16207" stroke-width="1.5" />
				<circle cx="78" cy="25" r="2" fill="#1f2937" />
				<circle cx="78.6" cy="24.3" r=".7" fill="#fff" />
				<path d="M77 33q3 2 6-1" fill="none" stroke="#9a3412" stroke-width="1.8" stroke-linecap="round" />
				<ellipse cx="72" cy="31" rx="3" ry="2" fill="#f9a8d4" />
			</svg>
		</span>
	</span>
</span>

<style>
	/* A caixa é o canto da tela: o que passa da beirada direita some. */
	/* Celular: em cima, à direita do título (abaixo do botão do topo), onde costuma ter espaço livre. */
	.years {
		position: absolute;
		top: 3.25rem;
		right: 0;
		z-index: 1100;
		width: 6.5rem;
		height: 4.875rem;
		overflow: hidden;
		opacity: 0.85;
		pointer-events: none;
		user-select: none;
	}
	.years.raised {
		top: 0.25rem;
	}
	/* Computador: embaixo à direita, presos à tela. */
	@media (min-width: 640px) {
		.years {
			position: fixed;
			top: auto;
			bottom: 6rem;
			width: 10rem;
			height: 7.5rem;
		}
	}

	.actor {
		position: absolute;
		right: 0;
		bottom: 0;
		display: block;
		opacity: 0;
		animation: 24s linear infinite;
	}
	/* Os dois param no mesmo lugar, perto da esquerda da caixa. */
	.old {
		width: 50%;
		height: 100%;
		animation-name: old-man;
	}
	/* Bebê com 60% da altura do vovô: menor que ele, mas dá para ler o 2027. */
	.baby {
		width: 67.5%;
		height: 60%;
		animation-name: baby;
	}
	.facing {
		display: block;
		width: 100%;
		height: 100%;
	}
	.old-facing {
		animation: old-facing 24s steps(1, end) infinite;
	}
	.baby-facing {
		transform: scaleX(-1);
	}
	/* O número da faixa vira junto com o corpo e é desvirado no lugar, para nunca aparecer espelhado. */
	.unflip {
		transform-box: fill-box;
		transform-origin: center;
	}
	.unflip.old-facing {
		animation-name: old-facing;
	}
	.baby-text {
		transform: scaleX(-1);
	}

	/* 0–40%: o vovô aparece no lugar, dá tchau, vira e vai andando para o canto até sumir. */
	@keyframes old-man {
		0% {
			opacity: 0;
			transform: translateX(-87.5%);
		}
		5%,
		25% {
			opacity: 1;
			transform: translateX(-87.5%);
		}
		40% {
			opacity: 1;
			transform: translateX(110%);
		}
		40.1%,
		100% {
			opacity: 0;
			transform: translateX(110%);
		}
	}
	@keyframes old-facing {
		0% {
			transform: none;
		}
		25% {
			transform: scaleX(-1);
		}
	}

	/* 44–90%: o bebê sai engatinhando do canto, chega aonde o vovô estava, para e some. */
	@keyframes baby {
		0%,
		44% {
			opacity: 1;
			transform: translateX(110%);
		}
		62%,
		80% {
			opacity: 1;
			transform: translateX(-39%);
		}
		90%,
		100% {
			opacity: 0;
			transform: translateX(-39%);
		}
	}

	.walk {
		animation: walk 0.7s ease-in-out infinite alternate;
		transform-origin: 50% 100%;
	}
	@keyframes walk {
		from {
			transform: translateY(0) rotate(-2deg);
		}
		to {
			transform: translateY(-3%) rotate(2deg);
		}
	}
	.wave {
		transform-origin: 42px 50px;
		animation: wave 24s ease-in-out infinite;
	}
	@keyframes wave {
		0%,
		8%,
		22%,
		100% {
			transform: rotate(0);
		}
		11%,
		17% {
			transform: rotate(-30deg);
		}
		14%,
		20% {
			transform: rotate(10deg);
		}
	}

	.crawl {
		animation: crawl 0.55s ease-in-out infinite alternate;
	}
	@keyframes crawl {
		from {
			transform: translateY(0) rotate(-1.5deg);
		}
		to {
			transform: translateY(-4%) rotate(1.5deg);
		}
	}
	.limbs-front,
	.limbs-back {
		transform-box: fill-box;
		transform-origin: 50% 0;
		animation: limbs 0.55s ease-in-out infinite alternate;
	}
	.limbs-back {
		animation-direction: alternate-reverse;
	}
	@keyframes limbs {
		from {
			transform: rotate(-12deg);
		}
		to {
			transform: rotate(12deg);
		}
	}

	/* Sem animação: só o bebê 2027, parado. */
	@media (prefers-reduced-motion: reduce) {
		.actor,
		.old-facing,
		.walk,
		.wave,
		.crawl,
		.limbs-front,
		.limbs-back {
			animation: none;
		}
		.baby {
			opacity: 1;
			transform: translateX(-39%);
		}
	}
</style>
