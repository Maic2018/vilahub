<!-- Touca de Natal (com luz e sombra, para parecer 3D) pendurada no canto da caixa do topo. Só enfeite. -->
<svg
	aria-hidden="true"
	viewBox="0 0 80 72"
	class="pointer-events-none absolute -top-3 -left-3 z-10 w-14 -rotate-[18deg] select-none sm:-top-4 sm:-left-5 sm:w-16"
	style="filter: drop-shadow(0 4px 4px rgb(60 10 30 / 0.35))"
>
	<defs>
		<linearGradient id="hat-red" x1="0" y1="0" x2="1" y2="0.3">
			<stop offset="0" stop-color="#8f1018" />
			<stop offset="0.45" stop-color="#e3313b" />
			<stop offset="0.7" stop-color="#c41a25" />
			<stop offset="1" stop-color="#7a0c14" />
		</linearGradient>
		<radialGradient id="hat-fur" cx="0.4" cy="0.3" r="0.8">
			<stop offset="0" stop-color="#ffffff" />
			<stop offset="0.7" stop-color="#f1edf3" />
			<stop offset="1" stop-color="#cfc6d6" />
		</radialGradient>
		<radialGradient id="hat-pom" cx="0.35" cy="0.3" r="0.75">
			<stop offset="0" stop-color="#ffffff" />
			<stop offset="0.6" stop-color="#eee9f1" />
			<stop offset="1" stop-color="#bdb3c6" />
		</radialGradient>
	</defs>
	<!-- Corpo que cai dobrado para a esquerda -->
	<path d="M14 54 C16 30 30 12 50 10 C66 9 72 26 70 54 Z" fill="url(#hat-red)" />
	<path d="M50 10 C38 8 22 14 13 28 C20 22 30 19 40 20 C44 16 47 13 50 10 Z" fill="url(#hat-red)" />
	<!-- Brilho e dobra -->
	<path d="M44 16 C36 22 30 34 28 50" fill="none" stroke="#ff7a80" stroke-width="3" stroke-linecap="round" opacity="0.55" />
	<path d="M40 20 C34 26 30 30 27 34" fill="none" stroke="#6b0a11" stroke-width="2" stroke-linecap="round" opacity="0.4" />
	<!-- Faixa de pelúcia fofinha -->
	<g fill="url(#hat-fur)">
		<rect x="6" y="48" width="70" height="16" rx="8" />
		<circle cx="12" cy="56" r="8" />
		<circle cx="24" cy="54" r="8.5" />
		<circle cx="38" cy="55" r="8.5" />
		<circle cx="52" cy="54" r="8.5" />
		<circle cx="66" cy="56" r="8.5" />
	</g>
	<!-- Pompom -->
	<circle cx="13" cy="30" r="8.5" fill="url(#hat-pom)" />
	<circle cx="10.5" cy="27" r="2.5" fill="#fff" opacity="0.9" />
</svg>
