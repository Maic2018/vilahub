export type Feedback = { kind: 'success' | 'error'; text: string };

export const FIELD_CLASS =
	'w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 focus:outline-none';

export const REVIEW_NOTICE = 'Sua sugestão é avaliada em até 3 dias e, se aprovada, adicionada.';

export async function postSuggestion(url: string, body: object): Promise<Feedback> {
	try {
		const response = await fetch(url, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify(body)
		});
		if (response.ok)
			return { kind: 'success', text: 'Sugestão enviada! Em até 3 dias ela será avaliada e, se aprovada, adicionada.' };

		const { message } = await response.json().catch(() => ({ message: 'Erro ao enviar.' }));
		return { kind: 'error', text: message };
	} catch {
		return { kind: 'error', text: 'Sem conexão. Tente novamente.' };
	}
}
