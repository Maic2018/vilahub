<script lang="ts">
	import { page } from '$app/state';
	import { SITE_NAME } from '$lib/utils/portal/seo';

	interface Props {
		title: string;
		description: string;
		/** JSON-LD já pronto (jsonLdScript), para o Google entender o que é a página. */
		jsonLd?: string;
	}

	let { title, description, jsonLd }: Props = $props();

	// Sem query string: filtros e buscas não viram páginas diferentes para o Google.
	const url = $derived(page.url.origin + page.url.pathname);
	const fullTitle = $derived(`${title} · ${SITE_NAME}`);
</script>

<svelte:head>
	<title>{fullTitle}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={url} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={SITE_NAME} />
	<meta property="og:locale" content="pt_BR" />
	<meta property="og:title" content={fullTitle} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={url} />
	<meta property="og:image" content={`${page.url.origin}/icon-512.png`} />
	{#if jsonLd}
		<!-- jsonLdScript escapa "<", então o conteúdo cadastrado não consegue fechar a tag. -->
		{@html jsonLd}
	{/if}
</svelte:head>
