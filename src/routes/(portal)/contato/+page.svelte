<script lang="ts">
	import PageMeta from '../(components)/PageMeta.svelte';
	import { CONTACT_KINDS, CONTACT_LIMITS, type ContactKind } from '$lib/utils/portal/contact';
	import { FIELD_CLASS, postSuggestion, type Feedback } from '$lib/utils/portal/suggestions';
	import { track } from '$lib/analytics/posthog';

	let kind = $state<ContactKind>('improvement');
	let message = $state('');
	let name = $state('');
	let contact = $state('');
	let sending = $state(false);
	let feedback = $state<Feedback | null>(null);

	const contactRequired = $derived(kind === 'contact');

	async function submit(submitEvent: SubmitEvent) {
		submitEvent.preventDefault();
		sending = true;
		const result = await postSuggestion('/api/portal/contact', { kind, message, name, contact });
		sending = false;
		track('contact_submitted', {
			success: result.kind === 'success',
			error: result.kind === 'error' ? result.text : undefined,
			kind,
			left_contact: Boolean(contact.trim())
		});
		feedback =
			result.kind === 'success' ? { kind: 'success', text: 'Mensagem enviada! Obrigado por ajudar a comunidade.' } : result;
		if (result.kind === 'success') message = '';
	}
</script>

<PageMeta
	title="Fale conosco"
	description="Mande sugestões de melhoria, elogios, reclamações ou fale com a equipe da Mundalera."
/>

<main class="mx-auto min-h-dvh max-w-2xl space-y-6 bg-gray-50 p-4">
	<header class="flex items-center justify-between">
		<div>
			<p class="text-sm font-semibold text-magenta">Fale conosco</p>
			<h1 class="font-poster mt-1 text-4xl text-gray-900 sm:text-5xl">Mundalera</h1>
			<p class="text-sm text-gray-500">Ideias, elogios, problemas: tudo ajuda a melhorar.</p>
		</div>
		<a href="/" class="text-sm max-sm:app:hidden font-medium text-indigo-600 hover:underline">← Mapa</a>
	</header>

	<form onsubmit={submit} class="space-y-4 rounded-2xl bg-white p-4 shadow-sm">
		<fieldset>
			<legend class="mb-2 text-sm font-medium text-gray-700">Sobre o que você quer falar?</legend>
			<div class="grid grid-cols-2 gap-2">
				{#each Object.entries(CONTACT_KINDS) as [key, { label, emoji }] (key)}
					<label
						class={[
							'flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-3 text-sm font-medium transition-colors has-focus-visible:outline-2 has-focus-visible:outline-indigo-600',
							kind === key ? 'border-indigo-600 bg-indigo-50 text-indigo-800' : 'border-gray-200 text-gray-700 hover:bg-gray-50'
						]}
					>
						<input type="radio" name="kind" value={key} bind:group={kind} class="sr-only" />
						<span aria-hidden="true" class="text-lg">{emoji}</span>
						{label}
					</label>
				{/each}
			</div>
		</fieldset>

		<label class="block space-y-1 text-sm text-gray-700">
			<span>Mensagem *</span>
			<textarea
				bind:value={message}
				required
				minlength={CONTACT_LIMITS.minMessage}
				maxlength={CONTACT_LIMITS.message}
				rows="5"
				class={FIELD_CLASS}
			></textarea>
		</label>

		<div class="grid gap-3 sm:grid-cols-2">
			<label class="block space-y-1 text-sm text-gray-700">
				<span>Seu nome</span>
				<input bind:value={name} maxlength={CONTACT_LIMITS.name} autocomplete="name" class={FIELD_CLASS} />
			</label>
			<label class="block space-y-1 text-sm text-gray-700">
				<span>Email ou WhatsApp{contactRequired ? ' *' : ' (para resposta)'}</span>
				<input bind:value={contact} required={contactRequired} maxlength={CONTACT_LIMITS.contact} class={FIELD_CLASS} />
			</label>
		</div>

		{#if feedback}
			<p role="status" class={['text-sm', feedback.kind === 'success' ? 'text-green-700' : 'text-red-600']}>
				{feedback.text}
			</p>
		{/if}

		<button
			type="submit"
			disabled={sending}
			class="w-full rounded-full bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
		>
			{sending ? 'Enviando…' : 'Enviar mensagem'}
		</button>
	</form>

</main>
