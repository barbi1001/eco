import { json } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { render } from 'svelty-email';
import nodemailer from 'nodemailer';
import OrderConfirmation, { plainText } from '$lib/emails/welcome.svelte';
import { STRAPI_URL } from '$lib/server/strapi';

/**
 * The confirmation email for a customer who left an address in the order form.
 *
 * Anyone can post here, so a request only says who ordered which pieces: the names and
 * the prices come from the shop's catalogue and the words from the template. That way
 * nobody can use the shop's mailbox to send a text of their own.
 *
 * Private env vars (never with a `VITE_` prefix, which would publish them):
 *   SMTP_USER  the mailbox to send from
 *   SMTP_PASS  its password; for Gmail an "app password", not the one used to sign in
 *   SMTP_HOST, SMTP_PORT  the mail server, Gmail when missing
 *   MAIL_FROM  the sender's address, when it is not SMTP_USER
 *
 * `VITE_EMAIL` and `VITE_PASSWORD`, which this endpoint used to read, still work so that
 * the existing deployment needs no change, but they should be renamed: any code for the
 * browser that mentioned them would publish the password.
 */
const HOST = env.SMTP_HOST || 'smtp.gmail.com';
const PORT = Number(env.SMTP_PORT) || 465;
const USER = env.SMTP_USER || env.VITE_EMAIL;
const PASS = env.SMTP_PASS || env.VITE_PASSWORD;
const FROM = env.MAIL_FROM || USER;

const PATIENCE_MS = 10_000;
const MAX_PIECES = 50;
const MAX_QUANTITY = 999;

const HOUR_MS = 60 * 60 * 1000;
const MAX_PER_RECIPIENT = 3;
const MAX_PER_VISITOR = 10;

const EMAIL = /^[^\s@,;:<>()[\]"\\]+@[^\s@,;:<>()[\]"\\]+\.[^\s@,;:<>()[\]"\\.]{2,}$/;
/** Only letters: a name with a dot or a slash could carry a link into the email. */
const NAME = /^[\p{L}\p{M}\s'"׳״-]{1,60}$/u;

const refuse = (status, error) => json({ success: false, error }, { status });

/** When emails were sent, by recipient and by visitor. Each server instance keeps its own. */
const recent = new Map();

function tooMany(key, max) {
	const since = Date.now() - HOUR_MS;
	return (recent.get(key) ?? []).filter((time) => time > since).length >= max;
}

function remember(...keys) {
	const since = Date.now() - HOUR_MS;
	for (const [key, times] of recent) if (times.at(-1) <= since) recent.delete(key);
	for (const key of keys) {
		recent.set(key, [...(recent.get(key) ?? []).filter((time) => time > since), Date.now()]);
	}
}

/** The quantity of each piece by its id, or null when the request makes no sense. */
function readPieces(items) {
	if (!Array.isArray(items) || !items.length || items.length > MAX_PIECES) return null;
	const pieces = new Map();
	for (const item of items) {
		const { id, quantity } = item ?? {};
		if (!Number.isSafeInteger(id) || id < 1 || pieces.has(id)) return null;
		if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) return null;
		pieces.set(id, quantity);
	}
	return pieces;
}

/** The ordered pieces as the catalogue knows them; one that is not in it is left out. */
async function lookUp(pieces) {
	const query = new URLSearchParams({
		'fields[0]': 'name',
		'fields[1]': 'price',
		'pagination[pageSize]': String(MAX_PIECES)
	});
	[...pieces.keys()].forEach((id, i) => query.set(`filters[id][$in][${i}]`, String(id)));

	const response = await fetch(`${STRAPI_URL}/api/items?${query}`, {
		signal: AbortSignal.timeout(PATIENCE_MS)
	});
	if (!response.ok) throw new Error(`Strapi answered ${response.status}`);
	const { data } = await response.json();
	const known = new Map(data.map(({ id, attributes }) => [id, attributes]));
	return [...pieces]
		.filter(([id]) => known.has(id))
		.map(([id, quantity]) => ({
			name: String(known.get(id).name ?? '').trim(),
			price: Number(known.get(id).price) || 0,
			quantity
		}));
}

export async function POST({ request, getClientAddress }) {
	let data;
	try {
		data = await request.json();
	} catch {
		return refuse(400, 'Invalid request body');
	}

	const email = typeof data?.email === 'string' ? data.email.trim() : '';
	if (email.length > 254 || !EMAIL.test(email)) return refuse(400, 'Invalid email address');
	const pieces = readPieces(data.items);
	if (!pieces) return refuse(400, 'Invalid items');
	const given = typeof data.name === 'string' ? data.name.trim() : '';
	const name = NAME.test(given) ? given : '';

	if (!USER || !PASS) {
		console.error('Mail is not configured: SMTP_USER / SMTP_PASS missing');
		return refuse(503, 'Mail is not configured');
	}

	const recipient = `to ${email.toLowerCase()}`;
	const visitor = `from ${getClientAddress()}`;
	if (tooMany(recipient, MAX_PER_RECIPIENT) || tooMany(visitor, MAX_PER_VISITOR)) {
		return refuse(429, 'Too many emails');
	}
	// Counted before it is sent, so that requests at the same moment are counted too
	remember(recipient, visitor);

	let items;
	try {
		items = await lookUp(pieces);
	} catch (error) {
		console.error('The confirmation email was not sent: no catalogue.', error);
		return refuse(502, 'The catalogue is not available');
	}
	if (items.length < pieces.size) return refuse(400, 'Unknown item');

	try {
		const { html } = await render(OrderConfirmation, { name, items });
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
			to: { name: '', address: email },
			subject: 'ההזמנה שלך אצל ברבי התקבלה',
			html,
			text: plainText({ name, items })
		});
	} catch (error) {
		// The reason without the customer's address, which the full error may quote
		const { code, responseCode, command } = error;
		console.error('The confirmation email was not sent.', code ?? error, responseCode, command);
		return refuse(502, 'The email was not sent');
	}

	return json({ success: true });
}
