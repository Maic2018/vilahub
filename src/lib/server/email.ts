import { error } from '@sveltejs/kit';
import nodemailer from 'nodemailer';
import { env } from '$env/dynamic/private';

// Gmail exige "senha de app" (não a senha normal da conta); configurar no .env, ver .env.example.
export async function sendNotificationEmail(subject: string, text: string, replyTo?: string) {
	const { SMTP_USER, SMTP_PASS, NOTIFY_EMAIL } = env;
	if (!SMTP_USER || !SMTP_PASS || !NOTIFY_EMAIL) {
		console.error('Email não configurado: preencha SMTP_USER, SMTP_PASS e NOTIFY_EMAIL no .env');
		error(503, 'Envio indisponível no momento. Tente mais tarde.');
	}

	const transport = nodemailer.createTransport({
		// Porta 587 (STARTTLS): alguns provedores bloqueiam a 465 em contas novas.
		host: 'smtp.gmail.com',
		port: 587,
		secure: false,
		requireTLS: true,
		auth: { user: SMTP_USER, pass: SMTP_PASS }
	});
	try {
		await transport.sendMail({ from: `Mundarela <${SMTP_USER}>`, to: NOTIFY_EMAIL, replyTo, subject, text });
	} catch (sendError) {
		console.error('Falha ao enviar email', sendError);
		error(502, 'Não foi possível enviar agora. Tente mais tarde.');
	}
}
