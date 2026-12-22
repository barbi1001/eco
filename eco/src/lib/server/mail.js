import { env } from '$env/dynamic/private';
import nodemailer from 'nodemailer';

/**
 * The shop's mailbox.
 *
 * Private env vars (never with a `VITE_` prefix, which would publish them):
 *   SMTP_USER  the mailbox to send from
 *   SMTP_PASS  its password; for Gmail an "app password", not the one used to sign in
 *   SMTP_HOST, SMTP_PORT  the mail server, Gmail when missing
 *   MAIL_FROM  the sender's address, when it is not SMTP_USER
 *
 * `VITE_EMAIL` and `VITE_PASSWORD`, which the site used to read, still work so that the
 * existing deployment needs no change, but they should be renamed: any code for the
 * browser that mentioned them would publish the password.
 */
const HOST = env.SMTP_HOST || 'smtp.gmail.com';
const PORT = Number(env.SMTP_PORT) || 465;
const USER = env.SMTP_USER || env.VITE_EMAIL;
const PASS = env.SMTP_PASS || env.VITE_PASSWORD;
const FROM = env.MAIL_FROM || USER;

const PATIENCE_MS = 10_000;

/** Until the mailbox is defined the forms work without it, and nobody is promised an email. */
export const isMailConfigured = () => Boolean(USER && PASS);

/** @param {{ to: string, subject: string, html: string, text: string }} message */
export async function sendMail({ to, ...message }) {
	const transporter = nodemailer.createTransport({
		host: HOST,
		port: PORT,
		secure: PORT === 465,
		requireTLS: true, // on any other port, never send the password in the clear
		auth: { user: USER, pass: PASS },
		connectionTimeout: PATIENCE_MS,
		greetingTimeout: PATIENCE_MS,
		socketTimeout: PATIENCE_MS
	});
	await transporter.sendMail({
		from: { name: 'BarB', address: FROM },
		to: { name: '', address: to },
		...message
	});
}
