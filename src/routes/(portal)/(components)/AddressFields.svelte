<script lang="ts">
	import type { Street } from '$lib/types/portal/streets';
	import { NEIGHBORHOODS, OTHER_NEIGHBORHOOD } from '$lib/utils/portal/address';
	import { FIELD_CLASS } from '$lib/utils/portal/suggestions';
	import StreetCombobox from './StreetCombobox.svelte';

	interface Props {
		streets: Street[];
		neighborhood: string;
		street: string;
		streetRequired?: boolean;
	}

	let { streets, neighborhood = $bindable(), street = $bindable(), streetRequired = false }: Props = $props();
</script>

<div class="grid grid-cols-2 gap-3">
	<label class="block space-y-1 text-sm text-gray-700">
		<span>Bairro *</span>
		<select bind:value={neighborhood} required class={FIELD_CLASS}>
			{#each NEIGHBORHOODS as option (option)}
				<option value={option}>{option}</option>
			{/each}
			<option value={OTHER_NEIGHBORHOOD}>{OTHER_NEIGHBORHOOD}</option>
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
			onselect={(chosen) => (neighborhood = chosen.neighborhood ?? OTHER_NEIGHBORHOOD)}
		/>
	</div>
</div>
