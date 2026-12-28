<script lang="ts">
	// Mãozinha de desenho apontando para cima (dicas de toque). Quem dá o tamanho é o pai, pela class.
	let { class: className = '' }: { class?: string } = $props();
	const uid = $props.id();
</script>

<!-- Só enfeite: não recebe cliques nem é lida. Cada parte tem contorno próprio, desenhada de trás para a frente. -->
<svg viewBox="0 0 44 54" aria-hidden="true" class={['pointer-events-none select-none', className]} style="filter: drop-shadow(0 2px 2px rgb(0 0 0 / 0.25))">
	<defs>
		<linearGradient id="pointing-hand-skin-{uid}" x1="0" y1="0" x2="1" y2="1">
			<stop offset="0" stop-color="#ffe4c4" />
			<stop offset="1" stop-color="#f6b98a" />
		</linearGradient>
	</defs>
	<g fill="url(#pointing-hand-skin-{uid})" stroke="#6b3a1f" stroke-width="2" stroke-linejoin="round">
		<!-- Polegar, de lado, meio escondido atrás do punho -->
		<ellipse cx="10" cy="36" rx="4.5" ry="7.5" transform="rotate(-18 10 36)" />
		<!-- Indicador, apontando -->
		<rect x="11.5" y="2" width="9.5" height="31" rx="4.75" />
		<!-- Costas da mão: punho fechado, com os nós dos dedos dobrados em cima -->
		<path d="M10 31 Q10 26 15 26 L21 26 Q24 22 27.5 25 Q30.5 22.5 33.5 26 Q36.5 24 38.5 28.5 L39 40 Q39 51 27 51 L21 51 Q10 51 10 41 Z" />
	</g>
	<!-- Vincos entre os dedos dobrados -->
	<g fill="none" stroke="#6b3a1f" stroke-width="1.4" stroke-linecap="round" opacity="0.7">
		<path d="M21.5 27 Q21 30 21.5 32" />
		<path d="M27.5 26.5 Q27 29.5 27.5 31.5" />
		<path d="M33.5 27.5 Q33 30 33.5 32" />
	</g>
	<!-- Unha (vista pelas costas da mão) e brilho -->
	<rect x="13.5" y="4" width="5.5" height="7" rx="2.75" fill="#fff4ea" stroke="#c9875a" stroke-width="0.8" />
	<path d="M14 15 L14 25" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity="0.55" />
	<path d="M16 38 Q24 41 33 38" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity="0.4" />
</svg>
