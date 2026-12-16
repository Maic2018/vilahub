<!--
	Touca de Natal pendurada no canto da caixa do topo. Só enfeite: não recebe cliques nem é lida.
	Imagem: "Santa hat.svg", de Theresa Knott, domínio público (Wikimedia Commons).
-->
<img
	src="/natal/touca.svg"
	alt=""
	aria-hidden="true"
	width="330"
	height="231"
	class="pointer-events-none absolute -top-1 -left-4 z-10 h-auto w-16 -rotate-[12deg] select-none sm:-top-1.5 sm:-left-10 sm:w-20"
	style="filter: drop-shadow(0 3px 3px rgb(60 10 30 / 0.3))"
/>

<style>
	/* Balança de leve, como touca de verdade pendurada no canto. */
	img {
		transform-origin: 60% 90%;
		animation: hat-sway 3.2s ease-in-out infinite alternate;
	}

	@keyframes hat-sway {
		from {
			transform: rotate(-5deg);
		}
		to {
			transform: rotate(6deg);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		img {
			animation: none;
		}
	}
</style>
