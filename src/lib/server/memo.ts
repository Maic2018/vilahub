/**
 * Guarda na memória do servidor o resultado de consultas pesadas que quase não mudam (contornos das áreas,
 * bolinhas dos pontos, eventos do mapa). O banco só muda com import + reinício do servidor; o ttl cobre
 * edições feitas no Studio direto no banco do site.
 * Pedidos ao mesmo tempo com o cache vazio esperam a mesma consulta (não consultam N vezes).
 */
const entries = new Map<string, { expires: number; value: Promise<unknown> }>();

export const MEMO_TTL_MS = 10 * 60 * 1000;

export function memo<T>(key: string, load: () => Promise<T>, ttlMs = MEMO_TTL_MS): Promise<T> {
	const now = Date.now();
	const cached = entries.get(key);
	if (cached && cached.expires > now) return cached.value as Promise<T>;
	// Limpa as vencidas (ex.: eventos do mapa de ontem), para a memória não crescer com o tempo.
	for (const [other, entry] of entries) if (entry.expires <= now) entries.delete(other);
	const value = load();
	entries.set(key, { expires: now + ttlMs, value });
	// Consulta que falhou não fica guardada: o próximo pedido tenta de novo.
	value.catch(() => entries.delete(key));
	return value;
}
