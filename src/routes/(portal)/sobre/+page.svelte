<script lang="ts">
	import Art from '$lib/illustrations/Art.svelte';
	import PageMeta from '../(components)/PageMeta.svelte';
</script>

<PageMeta
	title="Sobre a Mundalera"
	description="A Mundalera é o mapa feito pela comunidade: comércios, serviços, praças, igrejas e eventos de cada bairro, vila e aglomerado, num só lugar."
/>

<main class="mx-auto min-h-dvh max-w-2xl space-y-6 bg-gray-50 p-4">
	<header class="flex items-center justify-between">
		<div>
			<p class="text-sm font-semibold text-magenta">Sobre</p>
			<h1 class="font-poster mt-1 text-4xl text-gray-900 sm:text-5xl">Mundalera</h1>
		</div>
		<a href="/" class="text-sm max-sm:app:hidden font-medium text-indigo-600 hover:underline">← Mapa</a>
	</header>

	<section class="space-y-3 rounded-2xl bg-white p-4 text-gray-700 shadow-sm">
		<img src="/icon-512.png" alt="" class="h-16 w-16" />
		<p>
			A <strong>Mundalera</strong> é o mapa da comunidade: comércios, serviços, restaurantes, igrejas, praças e eventos de
			cada bairro, vila e aglomerado, num só lugar. Começou no Betânia, já cobre Belo Horizonte inteira e quer chegar ao
			Brasil todo.
		</p>
		<p>
			Quem faz é a própria comunidade: qualquer pessoa pode sugerir pontos, correções e eventos. Cada sugestão é conferida
			antes de entrar no mapa.
		</p>
	</section>

	<section class="space-y-3 rounded-2xl bg-white p-4 text-gray-700 shadow-sm">
		<h2 class="text-lg font-bold text-gray-900">Por que Mundalera?</h2>
		<p>
			O nome junta <strong>mundo</strong> com <strong>galera</strong>. É o mundo da galera do seu bairro: a padaria da
			esquina, a feira de domingo, a festa da praça, o vizinho que conserta tudo.
		</p>
		<p>
			Cada bairro, vila e aglomerado é um pequeno mundo, cheio de coisa boa que a gente nem sempre conhece. A Mundalera
			junta tudo num lugar só, feito pela própria galera.
		</p>
	</section>

	<p class="text-sm text-gray-500">
		Dados do mapa: © colaboradores do <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" class="text-indigo-600 hover:underline">OpenStreetMap</a>.
	</p>

	<nav class="flex gap-4 text-sm font-medium">
		<a href="/lugares" class="text-indigo-600 hover:underline"><Art emoji="📋" /> Lugares</a>
		<a href="/mural" class="text-indigo-600 hover:underline"><Art emoji="📅" /> Mural de eventos</a>
		<a href="/contato" class="text-indigo-600 hover:underline"><Art emoji="💬" /> Fale conosco</a>
	</nav>
</main>
