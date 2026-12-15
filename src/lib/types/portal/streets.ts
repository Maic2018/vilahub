export interface Street {
	name: string;
	/** Preenchido só para ruas dos bairros atendidos; null = rua de outro bairro da cidade. */
	neighborhood: string | null;
	south: number;
	west: number;
	north: number;
	east: number;
}
