export interface Street {
	name: string;
	/** Bairro onde fica a maior parte da rua; null = não caiu em nenhum. */
	neighborhood: string | null;
	south: number;
	west: number;
	north: number;
	east: number;
}
