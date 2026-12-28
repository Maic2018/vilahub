<script lang="ts">
	import { artFor } from './art';

	/** Mostra o desenho do emoji; sem desenho, o próprio emoji. */
	let { emoji, class: className = 'inline-block h-[1.15em] w-[1.15em] shrink-0 align-[-0.2em]' }: { emoji: string; class?: string } =
		$props();

	const art = $derived(artFor(emoji));
</script>

{#if art}
	<svg viewBox="0 0 64 64" class={className} aria-hidden="true">{@html art}</svg>
{:else}
	<span aria-hidden="true">{emoji}</span>
{/if}
