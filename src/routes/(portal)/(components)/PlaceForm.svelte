<script lang="ts">
	import { untrack } from 'svelte';
	import type { AreaSummary } from '$lib/types/portal/areas';
	import type { Category, MapPoint, Place } from '$lib/types/portal/places';
	import type { Street } from '$lib/types/portal/streets';
	import { CATEGORIES, PLACE_LIMITS, placeFormValues, streetAt } from '$lib/utils/portal/places';
	import { FIELD_CLASS, postSuggestion, type Feedback } from '$lib/utils/portal/suggestions';
	import AddressFields from './AddressFields.svelte';
	import { track } from '$lib/analytics/posthog';

	interface Props {
		streets: Street[];
		areas: AreaSummary[];
		/** Bairro já escolhido no mapa ('' na cidade toda: a pessoa escolhe). */
		defaultArea?: string;
		/** Ponto existente: o formulário vira "sugerir alteração", já preenchido. */
		place?: Place | null;
		/** Local marcado no mapa (só para ponto novo). */
		location?: MapPoint | null;
	}

	let { streets, areas, defaultArea = '', place = null, location = null }: Props = $props();

	// O formulário é recriado (com {#key}) ao trocar de ponto, então basta ler o valor inicial.
	const initial = untrack(() => (place ? placeFormValues(place) : null));

	let name = $state(initial?.name ?? '');
	let category = $state<Category | ''>(initial?.category ?? '');
	let neighborhood = $state(untrack(() => (place ? (place.community ?? place.neighborhood ?? defaultArea) : defaultArea)));
	let street = $state(initial?.street ?? '');
	let detail = $state(initial?.detail ?? '');
	let phone = $state(initial?.phone ?? '');
	let description = $state(initial?.description ?? '');
	let closed = $state(false);
	let sending = $state(false);
	let feedback = $state<Feedback | null>(null);

	// Marcou (ou arrastou) o pino: preenche a rua daquele lugar; a pessoa pode corrigir.
	$effect(() => {
		const found = location && streetAt(streets, location);
		if (!found) return;
		street = found.name;
		if (found.neighborhood && areas.some((area) => area.name === found.neighborhood)) neighborhood = found.neighborhood;
	});

	async function submit(submitEvent: SubmitEvent) {
		submitEvent.preventDefault();
		sending = true;
		feedback = await postSuggestion('/api/portal/places', {
			name,
			category,
			neighborhood,
			street,
			detail,
			phone,
			description,
			...(place ? { placeId: place.id, closed } : { location })
		});
		sending = false;
		track('place_suggestion_submitted', {
			mode: place ? 'edit' : 'new',
			success: feedback.kind === 'success',
			error: feedback.kind === 'error' ? feedback.text : undefined,
			category,
			neighborhood,
			has_location: Boolean(location),
			marked_closed: place ? closed : undefined,
			place_id: place?.id
		});
		if (feedback.kind === 'success' && !place) {
			name = street = detail = phone = description = '';
			category = '';
		}
	}
</script>

<form onsubmit={submit} class="space-y-3">
	{#if place}
		<label class="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
			<input type="checkbox" bind:checked={closed} class="h-4 w-4 accent-amber-600" />
			Este ponto fechou ou não existe mais
		</label>
	{/if}

	<label class="block space-y-1 text-sm text-gray-700">
		<span>Nome *</span>
		<input bind:value={name} required minlength="2" maxlength={PLACE_LIMITS.name} class={FIELD_CLASS} />
	</label>

	<label class="block space-y-1 text-sm text-gray-700">
		<span>Categoria *</span>
		<select bind:value={category} required class={FIELD_CLASS}>
			<option value="" disabled>Selecione</option>
			{#each Object.entries(CATEGORIES) as [key, { label, emoji }] (key)}
				<option value={key}>{emoji} {label}</option>
			{/each}
		</select>
	</label>

	<AddressFields {streets} {areas} bind:neighborhood bind:street streetRequired={!place && !location} />
	<p class="-mt-1 text-xs text-gray-500">
		Trabalha em casa e não quer mostrar o endereço? Coloque só a rua e deixe o número em branco.
	</p>

	<div class="grid grid-cols-2 gap-3">
		<label class="block space-y-1 text-sm text-gray-700">
			<span>Número / complemento</span>
			<input bind:value={detail} maxlength={PLACE_LIMITS.detail} class={FIELD_CLASS} />
		</label>
		<label class="block space-y-1 text-sm text-gray-700">
			<span>Telefone / WhatsApp</span>
			<input type="tel" bind:value={phone} maxlength={PLACE_LIMITS.phone} class={FIELD_CLASS} />
		</label>
	</div>

	<label class="block space-y-1 text-sm text-gray-700">
		<span>Descrição</span>
		<textarea bind:value={description} rows="3" maxlength={PLACE_LIMITS.description} class={FIELD_CLASS}></textarea>
	</label>

	{#if feedback}
		<p role="status" class={['text-sm', feedback.kind === 'success' ? 'text-green-700' : 'text-red-600']}>
			{feedback.text}
		</p>
	{/if}

	<button
		type="submit"
		disabled={sending}
		class="w-full rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
	>
		{sending ? 'Enviando…' : 'Enviar sugestão'}
	</button>
</form>
