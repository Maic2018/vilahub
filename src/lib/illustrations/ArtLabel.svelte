<script lang="ts">
	import Art from './Art.svelte';
	import { splitLeadingEmoji } from './art';

	/** Texto que começa com emoji ("💬 Fale conosco"): o emoji vira desenho. */
	let { label }: { label: string } = $props();

	const parts = $derived(splitLeadingEmoji(label));
</script>

{#if parts.emoji}<Art emoji={parts.emoji} /> {parts.text}{:else}{label}{/if}
