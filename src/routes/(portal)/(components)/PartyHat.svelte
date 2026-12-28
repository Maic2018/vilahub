<script lang="ts">
	// Chapéu de festa do Réveillon, usado pelo ícone da marca (BrandMark): quem posiciona é o pai, pela class.
	let { class: className = '' }: { class?: string } = $props();
	const uid = $props.id();
</script>

<!-- Só enfeite: não recebe cliques nem é lido. A base é curva, para assentar na "cabeça" do ícone. -->
<svg viewBox="0 0 60 66" aria-hidden="true" class={['hat pointer-events-none select-none', className]}>
	<defs>
		<!-- Luz da esquerda: o cone parece redondo. -->
		<linearGradient id="party-hat-gold-{uid}" x1="0" y1="0" x2="1" y2="0">
			<stop offset="0" stop-color="#fef3c7" />
			<stop offset="0.35" stop-color="#fbbf24" />
			<stop offset="0.75" stop-color="#f59e0b" />
			<stop offset="1" stop-color="#b45309" />
		</linearGradient>
		<radialGradient id="party-hat-pom-{uid}" cx="0.35" cy="0.35" r="0.7">
			<stop offset="0" stop-color="#fbcfe8" />
			<stop offset="0.5" stop-color="#ec4899" />
			<stop offset="1" stop-color="#9d174d" />
		</radialGradient>
		<clipPath id="party-hat-cone-{uid}"><path d="M8 55 L30 9 L52 55 Q30 63 8 55 Z" /></clipPath>
	</defs>

	<!-- Cone -->
	<path d="M8 55 L30 9 L52 55 Q30 63 8 55 Z" fill="url(#party-hat-gold-{uid})" />
	<g clip-path="url(#party-hat-cone-{uid})">
		<!-- Listras em espiral, curvas como se dessem a volta no cone. -->
		<path d="M0 46 Q30 36 60 26 L60 33 Q30 43 0 53 Z" fill="#7c3aed" opacity="0.9" />
		<path d="M0 30 Q30 21 60 11 L60 17 Q30 27 0 36 Z" fill="#db2777" opacity="0.9" />
		<!-- Bolinhas -->
		<g fill="#fff" opacity="0.85">
			<circle cx="22" cy="42" r="1.6" />
			<circle cx="36" cy="39" r="1.4" />
			<circle cx="29" cy="25" r="1.3" />
			<circle cx="40" cy="51" r="1.5" />
		</g>
		<!-- Sombra da direita, reforça o volume. -->
		<path d="M30 9 L52 55 Q46 57.5 40 58.5 Z" fill="#78350f" opacity="0.18" />
	</g>
	<path d="M8 55 L30 9 L52 55" fill="none" stroke="#92400e" stroke-width="1.4" stroke-linejoin="round" opacity="0.5" />

	<!-- Babado na base, seguindo a curva da cabeça. -->
	<path d="M7 55 Q30 64 53 55" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" />
	<path d="M7 55 Q30 64 53 55" fill="none" stroke="#f9a8d4" stroke-width="6" stroke-linecap="round" stroke-dasharray="0.1 5" />

	<!-- Pompom fofinho no bico, com fitinhas. -->
	<path d="M30 9 Q24 2 19 5" fill="none" stroke="#a855f7" stroke-width="1.6" stroke-linecap="round" />
	<path d="M30 9 Q37 3 41 7" fill="none" stroke="#facc15" stroke-width="1.6" stroke-linecap="round" />
	<g fill="url(#party-hat-pom-{uid})">
		<circle cx="30" cy="8" r="5.5" />
		<circle cx="26.5" cy="6.5" r="3.2" />
		<circle cx="33.5" cy="6.5" r="3.2" />
		<circle cx="30" cy="4" r="3.2" />
	</g>
	<circle cx="28.3" cy="5.6" r="1.3" fill="#fff" opacity="0.8" />
</svg>

<style>
	/* Balança de leve na cabeça do ícone. */
	.hat {
		transform-origin: 50% 88%;
		animation: hat-sway 3.2s ease-in-out infinite alternate;
		filter: drop-shadow(0 1px 1px rgb(60 30 0 / 0.35));
	}

	@keyframes hat-sway {
		from {
			transform: rotate(-22deg);
		}
		to {
			transform: rotate(-10deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.hat {
			animation: none;
			transform: rotate(-16deg);
		}
	}
</style>
