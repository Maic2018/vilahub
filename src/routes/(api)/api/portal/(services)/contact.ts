import { error } from '@sveltejs/kit';
import { sendSuggestion } from '$lib/server/suggestions';
import { formatContactEmail, validateContactMessage } from '$lib/utils/portal/contact';

export async function sendContactMessage(input: unknown, clientAddress: string) {
	const result = validateContactMessage(input);
	if ('error' in result) error(400, result.error);
	await sendSuggestion(formatContactEmail(result.data), clientAddress);
}
