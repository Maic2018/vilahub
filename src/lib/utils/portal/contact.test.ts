import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatContactEmail, validateContactMessage } from './contact.ts';

test('valida tipo, mensagem e exige contato só para "entrar em contato"', () => {
	const complaint = { kind: 'complaint', message: 'O mapa não abre no meu celular.' };
	assert.ok('data' in validateContactMessage(complaint));
	assert.ok('error' in validateContactMessage({ ...complaint, kind: 'toString' }));
	assert.ok('error' in validateContactMessage({ ...complaint, message: 'curta' }));
	assert.ok('error' in validateContactMessage({ ...complaint, kind: 'contact' }), 'contato sem email/WhatsApp');
	assert.ok('data' in validateContactMessage({ ...complaint, kind: 'contact', contact: '31 99999-0000' }));
});

test('responde direto para a pessoa quando ela deixa email', () => {
	const base = { kind: 'feedback' as const, name: 'Ana', message: 'Gostei muito!\nParabéns pelo projeto.' };
	const withEmail = formatContactEmail({ ...base, contact: 'ana@exemplo.com' });
	assert.equal(withEmail.replyTo, 'ana@exemplo.com');
	assert.equal(withEmail.subject, '[Mundarela] Feedback: Gostei muito! Parabéns pelo projeto.');
	assert.equal(formatContactEmail({ ...base, contact: '31 99999-0000' }).replyTo, undefined);
});
