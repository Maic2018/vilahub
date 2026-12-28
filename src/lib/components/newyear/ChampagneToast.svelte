<!-- Duas taças de espumante brindando, com bolhinhas subindo e um brilho no encontro. Só enfeite. -->
<svg viewBox="0 0 64 64" aria-hidden="true" class="h-full w-full overflow-visible">
	<defs>
		<linearGradient id="toast-wine" x1="0" y1="0" x2="0" y2="1">
			<stop offset="0" stop-color="#fef3c7" />
			<stop offset="1" stop-color="#f59e0b" />
		</linearGradient>
	</defs>
	<!-- Taça da esquerda, inclinada para a direita. -->
	<g transform="rotate(14 22 40)">
		<path d="M14 8 h14 l-2 22 a5 5 0 0 1 -10 0z" fill="#ffffff" fill-opacity="0.55" stroke="#b45309" stroke-width="1.5" />
		<path d="M15.2 15 h11.6 l-1.4 15 a4.2 4.2 0 0 1 -8.6 0z" fill="url(#toast-wine)" />
		<line x1="21" y1="35" x2="21" y2="52" stroke="#b45309" stroke-width="1.8" />
		<ellipse cx="21" cy="53" rx="6" ry="1.8" fill="#b45309" />
		<circle class="bubble" cx="19" cy="27" r="1" fill="#fff" />
		<circle class="bubble b2" cx="23" cy="24" r="0.8" fill="#fff" />
	</g>
	<!-- Taça da direita, inclinada para a esquerda. -->
	<g transform="rotate(-14 42 40)">
		<path d="M36 8 h14 l-2 22 a5 5 0 0 1 -10 0z" fill="#ffffff" fill-opacity="0.55" stroke="#b45309" stroke-width="1.5" />
		<path d="M37.2 15 h11.6 l-1.4 15 a4.2 4.2 0 0 1 -8.6 0z" fill="url(#toast-wine)" />
		<line x1="43" y1="35" x2="43" y2="52" stroke="#b45309" stroke-width="1.8" />
		<ellipse cx="43" cy="53" rx="6" ry="1.8" fill="#b45309" />
		<circle class="bubble b3" cx="41" cy="26" r="0.9" fill="#fff" />
		<circle class="bubble b4" cx="45" cy="28" r="1" fill="#fff" />
	</g>
	<!-- Brilho onde as taças se encontram. -->
	<path class="spark" d="M32 0 l1.8 4.6 4.6 1.8 -4.6 1.8 -1.8 4.6 -1.8 -4.6 -4.6 -1.8 4.6 -1.8z" fill="#facc15" />
</svg>

<style>
	.bubble {
		animation: rise 1.8s ease-in infinite;
	}
	.b2 {
		animation-delay: 0.5s;
	}
	.b3 {
		animation-delay: 0.9s;
	}
	.b4 {
		animation-delay: 1.3s;
	}

	@keyframes rise {
		from {
			transform: translateY(0);
			opacity: 1;
		}
		to {
			transform: translateY(-11px);
			opacity: 0;
		}
	}

	.spark {
		transform-origin: 32px 6px;
		animation: twinkle 1.6s ease-in-out infinite alternate;
	}

	@keyframes twinkle {
		from {
			transform: scale(0.6) rotate(0deg);
			opacity: 0.6;
		}
		to {
			transform: scale(1.15) rotate(20deg);
			opacity: 1;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.bubble,
		.spark {
			animation: none;
		}
	}
</style>
