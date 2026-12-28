<script lang="ts">
	import Art from '$lib/illustrations/Art.svelte';
	import ArtLabel from '$lib/illustrations/ArtLabel.svelte';
	import type { AreaSummary } from '$lib/types/portal/areas';
	import type { MapPoint, Place } from '$lib/types/portal/places';
	import type { Street } from '$lib/types/portal/streets';
	import { REVIEW_NOTICE, FIELD_CLASS } from '$lib/utils/portal/suggestions';
	import PlaceForm from './PlaceForm.svelte';
	import { track } from '$lib/analytics/posthog';

	export type PlacePanelState = { mode: 'new' | 'edit'; place: Place | null; location?: MapPoint | null };

	interface Props {
		places: Place[];
		streets: Street[];
		areas: AreaSummary[];
		/** Nome do bairro aberto no mapa; '' na cidade toda. */
		defaultArea: string;
		panel: PlacePanelState;
		onclose: () => void;
	}

	let { places, streets, areas, defaultArea, panel = $bindable(), onclose }: Props = $props();

	const MODES = [
		{ key: 'new', label: '➕ Adicionar novo' },
		{ key: 'edit', label: '✏️ Editar existente' }
	] as const;

	// Acima disso o GPS ainda não firmou (comum dentro de casa): melhor avisar para conferir o pino.
	const ROUGH_ACCURACY_METERS = 50;
	const LOCATION_TIMEOUT_MS = 15_000;

	let locating = $state(false);
	let locationMessage = $state('');

	function useMyLocation() {
		if (!navigator.geolocation) {
			track('place_suggestion_gps_clicked', { result: 'unsupported' });
			locationMessage = 'Este navegador não informa a localização. Marque o local no mapa.';
			return;
		}
		locating = true;
		locationMessage = '';
		navigator.geolocation.getCurrentPosition(
			({ coords }) => {
				locating = false;
				track('place_suggestion_gps_clicked', { result: 'success', accuracy_m: Math.round(coords.accuracy) });
				const round = (value: number) => Number(value.toFixed(6));
				panel = { ...panel, location: { latitude: round(coords.latitude), longitude: round(coords.longitude) } };
				if (coords.accuracy > ROUGH_ACCURACY_METERS)
					locationMessage = `Localização aproximada (~${Math.round(coords.accuracy)} m). Confira o pino e arraste se precisar.`;
			},
			(error) => {
				locating = false;
				track('place_suggestion_gps_clicked', { result: error.code === error.PERMISSION_DENIED ? 'denied' : 'error' });
				locationMessage =
					error.code === error.PERMISSION_DENIED
						? 'Sem permissão de localização. Libere nas configurações do navegador ou marque o local no mapa.'
						: 'Não foi possível pegar sua localização. Ligue o GPS ou marque o local no mapa.';
			},
			{ enableHighAccuracy: true, timeout: LOCATION_TIMEOUT_MS, maximumAge: 0 }
		);
	}

	function selectPlace(placeId: string) {
		panel = { mode: 'edit', place: places.find((place) => place.id === placeId) ?? null };
	}
</script>

<div class="space-y-3">
	<div class="flex items-start justify-between gap-3">
		<div>
			<h2 class="text-base font-semibold text-gray-900">Sugerir ponto</h2>
			<p class="text-xs text-gray-500">{REVIEW_NOTICE}</p>
		</div>
		<button type="button" onclick={onclose} aria-label="Fechar" class="rounded-full px-2 text-xl text-gray-400 hover:text-gray-700">
			×
		</button>
	</div>

	<div class="grid grid-cols-2 gap-1 rounded-full bg-gray-100 p-1" role="group" aria-label="Tipo de sugestão">
		{#each MODES as mode (mode.key)}
			<button
				type="button"
				aria-pressed={panel.mode === mode.key}
				onclick={() => {
					if (panel.mode === mode.key) return;
					panel = { mode: mode.key, place: null };
					track('place_suggestion_mode_changed', { mode: mode.key });
				}}
				class={[
					'rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
					panel.mode === mode.key ? 'bg-white text-indigo-700 shadow-sm' : 'text-gray-600 hover:text-gray-900'
				]}
			>
				<ArtLabel label={mode.label} />
			</button>
		{/each}
	</div>

	{#if panel.mode === 'edit'}
		<label class="block space-y-1 text-sm text-gray-700">
			<span>Qual ponto? *</span>
			<select value={panel.place?.id ?? ''} onchange={(event) => selectPlace(event.currentTarget.value)} class={FIELD_CLASS}>
				<option value="" disabled>Selecione o ponto</option>
				{#each places as place (place.id)}
					<option value={place.id}>{place.address ? `${place.name} — ${place.address}` : place.name}</option>
				{/each}
			</select>
		</label>
	{/if}

	{#if panel.mode === 'new'}
		<div class="flex items-center justify-between gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-900">
			{#if panel.location}
				<span><Art emoji="📍" /> Local marcado no mapa. Arraste o pino para ajustar.</span>
				<button
					type="button"
					onclick={() => ((panel = { ...panel, location: null }), (locationMessage = ''))}
					class="shrink-0 underline hover:text-indigo-700"
				>
					Desmarcar
				</button>
			{:else}
				<span>Está no local? Use o GPS. Ou clique com o botão direito no mapa (no celular, segure o dedo).</span>
				<button
					type="button"
					onclick={useMyLocation}
					disabled={locating}
					class="shrink-0 rounded-full bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
				>
					{#if locating}Localizando…{:else}<Art emoji="📍" /> Estou aqui{/if}
				</button>
			{/if}
		</div>
		{#if locationMessage}
			<p role="status" class="text-xs text-amber-700">{locationMessage}</p>
		{/if}
	{/if}

	{#if panel.mode === 'new' || panel.place}
		<!-- Recria o formulário ao trocar de ponto ou de modo, para recarregar os valores iniciais. -->
		{#key `${panel.mode}:${panel.place?.id}`}
			<PlaceForm {streets} {areas} {defaultArea} place={panel.place} location={panel.location ?? null} />
		{/key}
	{:else}
		<p class="text-sm text-gray-500">Escolha o ponto para ver os dados atuais e sugerir a correção.</p>
	{/if}
</div>
