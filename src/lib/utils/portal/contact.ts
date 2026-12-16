import { optionalText } from './address.ts';

export const CONTACT_KINDS = {
	improvement: { label: 'Sugestão de melhoria', emoji: '💡' },
	feedback: { label: 'Feedback', emoji: '💬' },
	complaint: { label: 'Reclamação', emoji: '⚠️' },
	contact: { label: 'Entrar em contato', emoji: '✉️' }
} as const;

export type ContactKind = keyof typeof CONTACT_KINDS;

export const CONTACT_LIMITS = { name: 80, contact: 120, message: 2000, minMessage: 10 } as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SUBJECT_PREVIEW_LENGTH = 60;

export interface ContactMessage {
	kind: ContactKind;
	name: string | null;
	contact: string | null;
	message: string;
}

export function validateContactMessage(input: unknown): { data: ContactMessage } | { error: string } {
	if (typeof input !== 'object' || input === null) return { error: 'Dados inválidos.' };
	const fields = input as Record<string, unknown>;

	const { kind } = fields;
	if (typeof kind !== 'string' || !Object.hasOwn(CONTACT_KINDS, kind)) return { error: 'Escolha o tipo de mensagem.' };

	const message = optionalText(fields.message);
	if (!message || message.length < CONTACT_LIMITS.minMessage)
		return { error: `Escreva a mensagem (pelo menos ${CONTACT_LIMITS.minMessage} letras).` };
	if (message.length > CONTACT_LIMITS.message) return { error: `A mensagem pode ter até ${CONTACT_LIMITS.message} caracteres.` };

	const name = optionalText(fields.name);
	if (name && name.length > CONTACT_LIMITS.name) return { error: `O nome pode ter até ${CONTACT_LIMITS.name} caracteres.` };

	const contact = optionalText(fields.contact);
	if (contact && contact.length > CONTACT_LIMITS.contact) return { error: 'Contato muito longo.' };
	if (kind === 'contact' && !contact) return { error: 'Informe seu email ou WhatsApp para a resposta.' };

	return { data: { kind: kind as ContactKind, name, contact, message } };
}

/** replyTo só quando o contato é um email: aí "Responder" no Gmail já vai para a pessoa. */
export function formatContactEmail(contactMessage: ContactMessage) {
	const { label } = CONTACT_KINDS[contactMessage.kind];
	const preview = contactMessage.message.replace(/\s+/g, ' ').slice(0, SUBJECT_PREVIEW_LENGTH);
	const replyTo = contactMessage.contact && EMAIL_PATTERN.test(contactMessage.contact) ? contactMessage.contact : undefined;
	const text = [
		`${label} enviada pela Mundarela.`,
		'',
		`Nome: ${contactMessage.name ?? '-'}`,
		`Contato: ${contactMessage.contact ?? '-'}`,
		'',
		contactMessage.message
	].join('\n');
	return { subject: `[Mundarela] ${label}: ${preview}`, text, replyTo };
}
