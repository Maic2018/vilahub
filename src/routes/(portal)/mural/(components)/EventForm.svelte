<script lang="ts">
	import Art from '$lib/illustrations/Art.svelte';
	import type { AreaSummary } from '$lib/types/portal/areas';
	import type { Place } from '$lib/types/portal/places';
	import type { Street } from '$lib/types/portal/streets';
	import { EVENT_LIMITS } from '$lib/utils/portal/events';
	import { FIELD_CLASS, REVIEW_NOTICE, postSuggestion, type Feedback } from '$lib/utils/portal/suggestions';
	import AddressFields from '../../(components)/AddressFields.svelte';
	import { track } from '$lib/analytics/posthog';

	interface Props {
		places: Place[];
		streets: Street[];
		areas: AreaSummary[];
		/** Bairro aberto no mural; '' na cidade toda. */
		defaultArea?: string;
	}

	let { places, streets, areas, defaultArea = '' }: Props = $props();

	let title = $state('');
	let date = $state('');
	let time = $state('');
	let placeId = $state('');
	let neighborhood = $state('');
	// Trocou de bairro no mural: o formulário acompanha.
	$effect.pre(() => {
		neighborhood = defaultArea;
	});
	let street = $state('');
	let location = $state('');
	let description = $state('');
	let sending = $state(false);
	let feedback = $state<Feedback | null>(null);

	async function submit(submitEvent: SubmitEvent) {
		submitEvent.preventDefault();
		sending = true;
		feedback = await postSuggestion('/api/portal/events', {
			title,
			description,
			neighborhood,
			street,
			location,
			placeId,
			// Sem horário, o evento fica à meia-noite local e aparece como "horário não informado".
			startsAt: new Date(`${date}T${time || '00:00'}`).toISOString()
		});
		sending = false;
		track('event_suggestion_submitted', {
			success: feedback.kind === 'success',
			error: feedback.kind === 'error' ? feedback.text : undefined,
			neighborhood,
			has_place: Boolean(placeId),
			has_time: Boolean(time)
		});
		if (feedback.kind === 'success') title = date = time = placeId = street = location = description = '';
	}
</script>

<details class="group rounded-2xl bg-white shadow-sm">
	<summary class="flex cursor-pointer list-none items-center justify-between gap-3 p-4">
		<span>
			<span class="block text-base font-semibold text-gray-900"><Art emoji="➕" /> Sugerir evento</span>
			<span class="block text-xs text-gray-500">{REVIEW_NOTICE}</span>
		</span>
		<span aria-hidden="true" class="text-gray-400 transition-transform group-open:rotate-180">▾</span>
	</summary>

	<form onsubmit={submit} class="space-y-3 px-4 pb-4">
		<label class="block space-y-1 text-sm text-gray-700">
			<span>Título *</span>
			<input bind:value={title} required minlength="3" maxlength={EVENT_LIMITS.title} class={FIELD_CLASS} />
		</label>

		<div class="grid grid-cols-2 gap-3">
			<label class="block space-y-1 text-sm text-gray-700">
				<span>Data *</span>
				<input type="date" bind:value={date} required class={FIELD_CLASS} />
			</label>
			<label class="block space-y-1 text-sm text-gray-700">
				<span>Horário</span>
				<input type="time" bind:value={time} class={FIELD_CLASS} />
			</label>
		</div>

		<AddressFields {streets} {areas} bind:neighborhood bind:street />

		<label class="block space-y-1 text-sm text-gray-700">
			<span>Número ou detalhe do local</span>
			<input bind:value={location} maxlength={EVENT_LIMITS.location} class={FIELD_CLASS} />
		</label>

		<label class="block space-y-1 text-sm text-gray-700">
			<span>Ponto do mapa</span>
			<select bind:value={placeId} class={FIELD_CLASS}>
				<option value="">Nenhum</option>
				{#each places as place (place.id)}
					<option value={place.id}>{place.address ? `${place.name} — ${place.address}` : place.name}</option>
				{/each}
			</select>
		</label>

		<label class="block space-y-1 text-sm text-gray-700">
			<span>Descrição</span>
			<textarea bind:value={description} rows="3" maxlength={EVENT_LIMITS.description} class={FIELD_CLASS}></textarea>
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
</details>
