<script lang="ts">
	import type { AreaKind, AreaSummary } from '$lib/types/portal/areas';
	import type { Street } from '$lib/types/portal/streets';
	import { AREA_KINDS } from '$lib/utils/portal/areas';
	import { FIELD_CLASS } from '$lib/utils/portal/suggestions';
	import StreetCombobox from './StreetCombobox.svelte';

	interface Props {
		streets: Street[];
		/** Bairros, comunidades e aglomerados da cidade, para o seletor de bairro. */
		areas: AreaSummary[];
		neighborhood: string;
		street: string;
		streetRequired?: boolean;
	}

	let { streets, areas, neighborhood = $bindable(), street = $bindable(), streetRequired = false }: Props = $props();

	// Comunidades primeiro, como no seletor do mapa; nomes repetidos (mesmo nome em regionais diferentes) aparecem uma vez.
	const KIND_ORDER: AreaKind[] = ['aglomerado', 'comunidade', 'bairro'];
	const groups = $derived(
		KIND_ORDER.map((kind) => ({
			kind,
			names: [...new Set(areas.filter((area) => area.kind === kind).map((area) => area.name))].sort((a, b) => a.localeCompare(b, 'pt-BR'))
		})).filter((group) => group.names.length)
	);
	const knownNames = $derived(new Set(areas.map((area) => area.name)));
</script>

<div class="grid grid-cols-2 gap-3">
	<label class="block space-y-1 text-sm text-gray-700">
		<span>Bairro / comunidade *</span>
		<select bind:value={neighborhood} required class={FIELD_CLASS}>
			<option value="" disabled>Selecione</option>
			{#each groups as group (group.kind)}
				<optgroup label={AREA_KINDS[group.kind].plural}>
					{#each group.names as name (name)}
						<option value={name}>{name}</option>
					{/each}
				</optgroup>
			{/each}
		</select>
	</label>
	<div class="space-y-1 text-sm text-gray-700">
		<span aria-hidden="true">Rua{streetRequired ? ' *' : ''}</span>
		<StreetCombobox
			{streets}
			bind:value={street}
			label={streetRequired ? 'Rua (obrigatório)' : 'Rua'}
			placeholder="Digite para buscar"
			required={streetRequired}
			inputClass={FIELD_CLASS}
			onselect={(chosen) => chosen.neighborhood && knownNames.has(chosen.neighborhood) && (neighborhood = chosen.neighborhood)}
		/>
	</div>
</div>
