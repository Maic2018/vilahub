// Contador de visitas do próprio aparelho (localStorage), para saber se a pessoa voltou sem depender de login.
// Visita = abrir o site depois de 30 min sem usar (o mesmo corte de sessão do PostHog).
// Só datas e contagem: nada sobre a pessoa. No iPhone o Safari apaga o localStorage após 7 dias sem visita.

export interface VisitLog {
	/** Primeira visita (ISO). */
	first: string;
	/** Última atividade (ISO): renovada a cada página vista. */
	last: string;
	count: number;
}

export interface VisitInfo {
	visit_number: number;
	returning: boolean;
	/** Dias desde a última visita (null na primeira). */
	days_since_last_visit: number | null;
	first_visit_date: string;
	/** Esta página abriu uma visita nova (não é a mesma visita continuando). */
	new_visit: boolean;
}

const VISIT_GAP_MS = 30 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Registra a atividade de agora e diz em que visita a pessoa está. Dado guardado estragado = recomeça. */
export function registerVisit(stored: VisitLog | null, now = new Date()): { log: VisitLog; info: VisitInfo } {
	const valid = stored && Number.isFinite(stored.count) && !Number.isNaN(Date.parse(stored.last)) && !Number.isNaN(Date.parse(stored.first));
	if (!valid) {
		const log = { first: now.toISOString(), last: now.toISOString(), count: 1 };
		return { log, info: { visit_number: 1, returning: false, days_since_last_visit: null, first_visit_date: log.first.slice(0, 10), new_visit: true } };
	}
	const gap = now.getTime() - Date.parse(stored.last);
	const newVisit = gap > VISIT_GAP_MS;
	const count = newVisit ? stored.count + 1 : stored.count;
	const log = { first: stored.first, last: now.toISOString(), count };
	return {
		log,
		info: {
			visit_number: count,
			returning: count > 1,
			days_since_last_visit: newVisit ? Math.floor(gap / DAY_MS) : null,
			first_visit_date: stored.first.slice(0, 10),
			new_visit: newVisit
		}
	};
}

const STORAGE_KEY = 'mundalera_visits';

export function readVisitLog(storage: Storage): VisitLog | null {
	try {
		return JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null');
	} catch {
		return null;
	}
}

export function writeVisitLog(storage: Storage, log: VisitLog) {
	try {
		storage.setItem(STORAGE_KEY, JSON.stringify(log));
	} catch {
		// Modo anônimo sem espaço: segue sem contar.
	}
}
