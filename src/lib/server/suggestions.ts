import { error } from '@sveltejs/kit';
import { sendNotificationEmail } from '$lib/server/email';
import { createRateLimiter } from '$lib/utils/rate-limit';

const SUGGESTIONS_PER_HOUR = 5;
const ONE_HOUR_MS = 60 * 60 * 1000;
// Um limite só para pontos, eventos e fale conosco: o que se protege é a caixa de email.
const isSuggestionAllowed = createRateLimiter(SUGGESTIONS_PER_HOUR, ONE_HOUR_MS);

// Sugestões do público não vão direto para o site: chegam por email e o dono cadastra o que aprovar.
export async function sendSuggestion(email: { subject: string; text: string; replyTo?: string }, clientAddress: string) {
	if (!isSuggestionAllowed(clientAddress)) error(429, 'Muitas sugestões seguidas. Tente de novo mais tarde.');
	await sendNotificationEmail(email.subject, email.text, email.replyTo);
}
