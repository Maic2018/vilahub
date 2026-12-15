// shortcut: lista fixa enquanto só o Betânia é atendido; virar tabela quando entrarem outros bairros.
export const NEIGHBORHOODS = ['Betânia'];
export const CITY = 'Belo Horizonte · MG';
// Nos formulários dá para sugerir algo fora da comunidade, numa rua de outro bairro da cidade.
export const OTHER_NEIGHBORHOOD = 'Outro bairro';
const ACCEPTED_NEIGHBORHOODS: string[] = [...NEIGHBORHOODS, OTHER_NEIGHBORHOOD];

export const STREET_MAX_LENGTH = 120;

export const optionalText = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null);

/** Bairro para escrever em endereço: "Outro bairro" não ajuda ninguém a achar o lugar. */
export const addressNeighborhood = (neighborhood: string) => (neighborhood === OTHER_NEIGHBORHOOD ? null : neighborhood);

// Endereços vêm como "Rua X, 123": a rua é o trecho antes da vírgula.
export const streetOf = (address: string) => address.split(',')[0].trim();

export function validateAddress(
	fields: Record<string, unknown>
): { error: string } | { neighborhood: string; street: string | null } {
	// NFC: o mesmo "â" pode chegar em duas formas Unicode diferentes.
	const neighborhood = ACCEPTED_NEIGHBORHOODS.find((option) => option === optionalText(fields.neighborhood)?.normalize('NFC'));
	if (!neighborhood) return { error: 'Selecione o bairro.' };

	const street = optionalText(fields.street);
	if (street && street.length > STREET_MAX_LENGTH)
		return { error: `A rua pode ter até ${STREET_MAX_LENGTH} caracteres.` };

	return { neighborhood, street };
}
