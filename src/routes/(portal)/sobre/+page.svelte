<script lang="ts">
	import { NEIGHBORHOODS } from '$lib/utils/portal/address';
	import PageMeta from '../(components)/PageMeta.svelte';
</script>

<PageMeta
	title={`Sobre · ${NEIGHBORHOODS[0]}`}
	description={`A Mundarela é o mapa da comunidade do ${NEIGHBORHOODS[0]}, em Belo Horizonte, feito pelos próprios moradores.`}
/>

<main class="mx-auto min-h-dvh max-w-2xl space-y-6 bg-gray-50 p-4">
	<header class="flex items-center justify-between">
		<div>
			<p class="text-xs font-medium tracking-wide text-indigo-600 uppercase">Sobre</p>
			<h1 class="text-3xl font-extrabold text-gray-900">{NEIGHBORHOODS[0]}</h1>
		</div>
		<a href="/" class="text-sm font-medium text-indigo-600 hover:underline">← Mapa</a>
	</header>

	<section class="space-y-3 rounded-2xl bg-white p-4 text-gray-700 shadow-sm">
		<img src="/icon-512.png" alt="" class="h-16 w-16" />
		<p>
			A <strong>Mundarela</strong> é o mapa da comunidade do {NEIGHBORHOODS[0]}: comércios, serviços, igrejas, praças e eventos
			do bairro, num só lugar.
		</p>
		<p>
			Quem faz é a própria comunidade: qualquer pessoa pode sugerir pontos, correções e eventos. Cada sugestão é conferida
			antes de entrar no mapa.
		</p>
		<p class="text-sm text-gray-500">
			Dados do mapa: © colaboradores do <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener" class="text-indigo-600 hover:underline">OpenStreetMap</a>.
		</p>
	</section>

	<nav class="flex gap-4 text-sm font-medium">
		<a href="/lugares" class="text-indigo-600 hover:underline">📋 Lugares</a>
		<a href="/mural" class="text-indigo-600 hover:underline">📅 Mural de eventos</a>
		<a href="/contato" class="text-indigo-600 hover:underline">💬 Fale conosco</a>
	</nav>
</main>
