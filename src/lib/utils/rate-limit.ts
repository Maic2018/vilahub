// shortcut: em memória, zera ao reiniciar e não funciona com várias instâncias; usar Redis/captcha se o site crescer.
export function createRateLimiter(maxRequests: number, windowMs: number) {
	const requestsByKey = new Map<string, number[]>();

	return function isAllowed(key: string, now = Date.now()) {
		const recent = (requestsByKey.get(key) ?? []).filter((time) => now - time < windowMs);
		if (recent.length >= maxRequests) {
			requestsByKey.set(key, recent);
			return false;
		}
		requestsByKey.set(key, [...recent, now]);
		return true;
	};
}
