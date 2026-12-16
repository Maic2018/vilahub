<script lang="ts">
	import PageMeta from '../(components)/PageMeta.svelte';
</script>

<PageMeta
	title="Sobre a Mundarela"
	description="A Mundarela é o mapa feito pela comunidade: comércios, serviços, praças, igrejas e eventos de cada bairro, vila e aglomerado, num só lugar."
/>

<main class="mx-auto min-h-dvh max-w-2xl space-y-6 bg-gray-50 p-4">
	<header class="flex items-center justify-between">
		<div>
			<p class="text-xs font-medium tracking-wide text-indigo-600 uppercase">Sobre</p>
			<h1 class="text-3xl font-extrabold text-gray-900">Mundarela</h1>
		</div>
		<a href="/" class="text-sm font-medium text-indigo-600 hover:underline">← Mapa</a>
	</header>

	<section class="space-y-3 rounded-2xl bg-white p-4 text-gray-700 shadow-sm">
		<img src="/icon-512.png" alt="" class="h-16 w-16" />
		<p>
			A <strong>Mundarela</strong> é o mapa da comunidade: comércios, serviços, restaurantes, igrejas, praças e eventos de
			cada bairro, vila e aglomerado, num só lugar. Começou no Betânia, já cobre Belo Horizonte inteira e quer chegar ao
			Brasil todo.
		</p>
		<p>
			Quem faz é a própria comunidade: qualquer pessoa pode sugerir pontos, correções e eventos. Cada sugestão é conferida
			antes de entrar no mapa.
		</p>
	</section>

	<section class="space-y-3 rounded-2xl bg-white p-4 text-gray-700 shadow-sm">
		<h2 class="text-lg font-bold text-gray-900">Por que Mundarela?</h2>
		<p>
			O nome junta <strong>mundo</strong> com o jeito carinhoso das palavras que terminam em <em>-ela</em>, como
			<em>ruela</em>, <em>viela</em> e <em>janela</em>. É o mundo que cabe na sua rua.
		</p>
		<p>
			Lembra também o <em>mundaréu</em>: aquele monte de gente e de coisa boa que existe perto de casa e que a gente nem
			sempre conhece. A padaria da esquina, a feira de domingo, a festa da praça, o vizinho que conserta tudo.
		</p>
		<p>
			A ideia é simples: cada bairro é um pequeno mundo, e a Mundarela ajuda você a descobrir o seu.
		</p>
	</section>

	<p class="text-sm text-gray-500">
		Dados do mapa: © colaboradores do <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" class="text-indigo-600 hover:underline">OpenStreetMap</a>.
	</p>

	<nav class="flex gap-4 text-sm font-medium">
		<a href="/lugares" class="text-indigo-600 hover:underline">📋 Lugares</a>
		<a href="/mural" class="text-indigo-600 hover:underline">📅 Mural de eventos</a>
		<a href="/contato" class="text-indigo-600 hover:underline">💬 Fale conosco</a>
	</nav>
</main>
