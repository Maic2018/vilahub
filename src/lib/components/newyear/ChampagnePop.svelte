<!-- Garrafa de espumante estourando: rolha voando, espuma jorrando e confete. Repete a cada poucos segundos. Só enfeite. -->
<svg viewBox="0 0 120 110" aria-hidden="true" class="h-full w-full overflow-visible">
	<defs>
		<linearGradient id="pop-glass" x1="0" y1="0" x2="1" y2="0">
			<stop offset="0" stop-color="#14532d" />
			<stop offset="0.45" stop-color="#22c55e" />
			<stop offset="1" stop-color="#14532d" />
		</linearGradient>
		<linearGradient id="pop-foil" x1="0" y1="0" x2="1" y2="0">
			<stop offset="0" stop-color="#b45309" />
			<stop offset="0.5" stop-color="#fde68a" />
			<stop offset="1" stop-color="#b45309" />
		</linearGradient>
	</defs>

	<!-- Garrafa inclinada, com o gargalo para cima e à direita. -->
	<g transform="rotate(35 40 80)"><g class="bottle">
		<path d="M30 104 v-38 q0 -10 6 -16 v-16 h8 v16 q6 6 6 16 v38 q0 4 -4 4 h-12 q-4 0 -4 -4z" fill="url(#pop-glass)" stroke="#052e16" stroke-width="1.5" />
		<path d="M36 34 h8 v14 h-8z" fill="url(#pop-foil)" />
		<rect x="31.5" y="72" width="17" height="18" rx="2" fill="#fef3c7" stroke="#b45309" stroke-width="1" />
		<path d="M35 78 h10 M35 82 h10 M37 86 h6" stroke="#b45309" stroke-width="1.2" stroke-linecap="round" />
		<path d="M33 60 q1 -6 4 -9" stroke="#fff" stroke-opacity="0.5" stroke-width="2" fill="none" stroke-linecap="round" />
	</g></g>

	<!-- Espuma saindo do gargalo (o gargalo fica em ~ (62, 46)). -->
	<g class="foam">
		<circle cx="67" cy="40" r="4" fill="#fffbeb" />
		<circle cx="71" cy="34" r="5" fill="#fef3c7" />
		<circle cx="75" cy="27" r="4.5" fill="#fffbeb" />
		<circle cx="79" cy="21" r="3.5" fill="#fde68a" />
		<circle cx="74" cy="36" r="2.5" fill="#fde68a" />
	</g>

	<!-- Gotinhas espirrando. -->
	<g fill="#fcd34d">
		<circle class="drop d1" cx="66" cy="42" r="1.8" />
		<circle class="drop d2" cx="66" cy="42" r="1.4" />
		<circle class="drop d3" cx="66" cy="42" r="1.6" />
		<circle class="drop d4" cx="66" cy="42" r="1.2" />
	</g>

	<!-- Rolha voando. -->
	<g class="cork">
		<rect x="63" y="36" width="6" height="8" rx="2" fill="#d6a76c" stroke="#92400e" stroke-width="1" />
	</g>

	<!-- Confete. -->
	<g>
		<rect class="conf c1" x="70" y="30" width="3" height="5" fill="#ec4899" />
		<rect class="conf c2" x="70" y="30" width="3" height="5" fill="#6366f1" />
		<rect class="conf c3" x="70" y="30" width="3" height="5" fill="#facc15" />
		<rect class="conf c4" x="70" y="30" width="3" height="5" fill="#22c55e" />
		<rect class="conf c5" x="70" y="30" width="3" height="5" fill="#f97316" />
	</g>

	<!-- Estrelinha do "pop". -->
	<path class="burst" d="M66 32 l2.5 6 6 2.5 -6 2.5 -2.5 6 -2.5 -6 -6 -2.5 6 -2.5z" fill="#facc15" />
</svg>

<style>
	/* Ciclo de 3,2 s: a garrafa treme, estoura e a espuma/rolha/confete saem. */
	.bottle {
		animation: shake 3.2s ease-in-out infinite;
	}
	@keyframes shake {
		0%,
		8% {
			translate: 0 0;
		}
		10% {
			translate: -1px 0;
		}
		12% {
			translate: 1px 0;
		}
		14% {
			translate: -1px 0;
		}
		16% {
			translate: 1px 0;
		}
		20% {
			translate: -2px 2px;
		}
		30%,
		100% {
			translate: 0 0;
		}
	}

	.cork {
		transform-box: fill-box;
		transform-origin: center;
		animation: cork 3.2s cubic-bezier(0.2, 0.7, 0.3, 1) infinite;
	}
	@keyframes cork {
		0%,
		18% {
			transform: translate(0, 0) rotate(35deg);
			opacity: 1;
		}
		55% {
			transform: translate(28px, -44px) rotate(400deg);
			opacity: 1;
		}
		70%,
		100% {
			transform: translate(36px, -36px) rotate(520deg);
			opacity: 0;
		}
	}

	.foam {
		transform-origin: 66px 42px;
		animation: foam 3.2s ease-out infinite;
	}
	@keyframes foam {
		0%,
		18% {
			transform: scale(0);
			opacity: 0;
		}
		28% {
			transform: scale(1.1);
			opacity: 1;
		}
		70% {
			transform: scale(1);
			opacity: 0.9;
		}
		90%,
		100% {
			transform: scale(0.6);
			opacity: 0;
		}
	}

	.burst {
		transform-box: fill-box;
		transform-origin: center;
		animation: burst 3.2s ease-out infinite;
	}
	@keyframes burst {
		0%,
		18% {
			transform: scale(0);
			opacity: 0;
		}
		24% {
			transform: scale(1.6) rotate(20deg);
			opacity: 1;
		}
		40%,
		100% {
			transform: scale(0.2) rotate(45deg);
			opacity: 0;
		}
	}

	.drop,
	.conf {
		opacity: 0;
		animation: 3.2s ease-out infinite;
		transform-box: fill-box;
		transform-origin: center;
	}
	.d1 {
		animation-name: d1;
	}
	.d2 {
		animation-name: d2;
	}
	.d3 {
		animation-name: d3;
	}
	.d4 {
		animation-name: d4;
	}
	@keyframes d1 {
		0%,
		20% {
			transform: translate(0, 0);
			opacity: 0;
		}
		25% {
			opacity: 1;
		}
		60%,
		100% {
			transform: translate(30px, -28px);
			opacity: 0;
		}
	}
	@keyframes d2 {
		0%,
		21% {
			transform: translate(0, 0);
			opacity: 0;
		}
		26% {
			opacity: 1;
		}
		62%,
		100% {
			transform: translate(38px, -10px);
			opacity: 0;
		}
	}
	@keyframes d3 {
		0%,
		22% {
			transform: translate(0, 0);
			opacity: 0;
		}
		27% {
			opacity: 1;
		}
		64%,
		100% {
			transform: translate(14px, -38px);
			opacity: 0;
		}
	}
	@keyframes d4 {
		0%,
		23% {
			transform: translate(0, 0);
			opacity: 0;
		}
		28% {
			opacity: 1;
		}
		66%,
		100% {
			transform: translate(42px, 6px);
			opacity: 0;
		}
	}

	.c1 {
		animation-name: c1;
	}
	.c2 {
		animation-name: c2;
	}
	.c3 {
		animation-name: c3;
	}
	.c4 {
		animation-name: c4;
	}
	.c5 {
		animation-name: c5;
	}
	@keyframes c1 {
		0%,
		20% {
			transform: translate(0, 0) rotate(0);
			opacity: 0;
		}
		26% {
			opacity: 1;
		}
		50% {
			transform: translate(18px, -34px) rotate(180deg);
		}
		90%,
		100% {
			transform: translate(26px, 10px) rotate(540deg);
			opacity: 0;
		}
	}
	@keyframes c2 {
		0%,
		21% {
			transform: translate(0, 0) rotate(0);
			opacity: 0;
		}
		27% {
			opacity: 1;
		}
		50% {
			transform: translate(34px, -24px) rotate(-200deg);
		}
		92%,
		100% {
			transform: translate(44px, 16px) rotate(-560deg);
			opacity: 0;
		}
	}
	@keyframes c3 {
		0%,
		22% {
			transform: translate(0, 0) rotate(0);
			opacity: 0;
		}
		28% {
			opacity: 1;
		}
		50% {
			transform: translate(2px, -40px) rotate(220deg);
		}
		94%,
		100% {
			transform: translate(-6px, 4px) rotate(600deg);
			opacity: 0;
		}
	}
	@keyframes c4 {
		0%,
		20% {
			transform: translate(0, 0) rotate(0);
			opacity: 0;
		}
		26% {
			opacity: 1;
		}
		50% {
			transform: translate(40px, -8px) rotate(160deg);
		}
		90%,
		100% {
			transform: translate(50px, 24px) rotate(480deg);
			opacity: 0;
		}
	}
	@keyframes c5 {
		0%,
		21% {
			transform: translate(0, 0) rotate(0);
			opacity: 0;
		}
		27% {
			opacity: 1;
		}
		50% {
			transform: translate(-10px, -30px) rotate(-180deg);
		}
		92%,
		100% {
			transform: translate(-18px, 12px) rotate(-520deg);
			opacity: 0;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.bottle,
		.cork,
		.foam,
		.burst,
		.drop,
		.conf {
			animation: none;
		}
		.foam {
			transform: none;
			opacity: 1;
		}
		.cork {
			transform: translate(28px, -44px) rotate(60deg);
		}
	}
</style>
