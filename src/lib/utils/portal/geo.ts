/**
 * Ray casting: o ponto está dentro se uma semirreta a partir dele cruza o contorno um número ímpar
 * de vezes. Contando todos os anéis juntos, bairro em pedaços também funciona.
 */
export function isInsideRings([latitude, longitude]: [number, number], rings: [number, number][][]) {
	let inside = false;
	for (const ring of rings) {
		for (let index = 1; index < ring.length; index++) {
			const [startLatitude, startLongitude] = ring[index - 1];
			const [endLatitude, endLongitude] = ring[index];
			const crosses = startLatitude > latitude !== endLatitude > latitude;
			if (
				crosses &&
				longitude < ((endLongitude - startLongitude) * (latitude - startLatitude)) / (endLatitude - startLatitude) + startLongitude
			)
				inside = !inside;
		}
	}
	return inside;
}
