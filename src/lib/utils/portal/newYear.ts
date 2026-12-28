import { dateKey } from './events.ts';

/**
 * Página /reveillon: o próximo Réveillon (de janeiro até o Dia de Reis, o que acabou de acontecer).
 * Mostra os eventos de 26/12 a 06/01, como os enfeites da época (festiveSeason).
 */
export function newYearWindow(now = new Date()) {
	const [year, month, day] = dateKey(now).split('-').map(Number);
	// Até o Dia de Reis ainda é o Réveillon que passou; depois disso, o próximo.
	const newYear = month === 1 && day <= 6 ? year : year + 1;
	return { year: newYear, from: dateKey(now), to: `${newYear}-01-06` };
}
