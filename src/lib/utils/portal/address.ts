export const CITY = 'Belo Horizonte · MG';

export const STREET_MAX_LENGTH = 120;
export const NEIGHBORHOOD_MAX_LENGTH = 120;

export const optionalText = (value: unknown) => (typeof value === 'string' && value.trim() ? value.trim() : null);

// Endereços vêm como "Rua X, 123": a rua é o trecho antes da vírgula.
export const streetOf = (address: string) => address.split(',')[0].trim();

/**
 * Bairro (ou comunidade) é obrigatório; a rua não. Vem do seletor com as áreas da cidade e só vai para o
 * email de moderação, então basta texto curto.
 */
export function validateAddress(
	fields: Record<string, unknown>
): { error: string } | { neighborhood: string; street: string | null } {
	// NFC: o mesmo "â" pode chegar em duas formas Unicode diferentes.
	const neighborhood = optionalText(fields.neighborhood)?.normalize('NFC');
	if (!neighborhood) return { error: 'Selecione o bairro ou a comunidade.' };
	if (neighborhood.length > NEIGHBORHOOD_MAX_LENGTH) return { error: 'Bairro inválido.' };

	const street = optionalText(fields.street);
	if (street && street.length > STREET_MAX_LENGTH)
		return { error: `A rua pode ter até ${STREET_MAX_LENGTH} caracteres.` };

	return { neighborhood, street };
}
