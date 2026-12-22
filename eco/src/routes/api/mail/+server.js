import { json } from '@sveltejs/kit';
import { render } from 'svelty-email';
import OrderConfirmation, { plainText as orderText } from '$lib/emails/welcome.svelte';
import WorkshopConfirmation, { plainText as workshopText } from '$lib/emails/workshop.svelte';
import { MOST_PEOPLE } from '$lib/data/workshop.js';
import { readCount, readEmail, readPieces } from '$lib/server/forms';
import { isMailConfigured, sendMail } from '$lib/server/mail';
import { lookUp } from '$lib/server/strapi';

/**
 * The confirmation email for a customer who left an address in the order form, or in the
 * form of the workshop.
 *
 * Anyone can post here, so a request only says who ordered which pieces (`items`) or how
 * many are coming to the workshop (`people`): the names and the prices come from the
 * shop's catalogue and the words from the template. That way nobody can use the shop's
 * mailbox to send a text of their own.
 */

const HOUR_MS = 60 * 60 * 1000;
const MAX_PER_RECIPIENT = 3;
const MAX_PER_VISITOR = 10;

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

export async function POST({ request, getClientAddress }) {
	let data;
	try {
		data = await request.json();
	} catch {
		return refuse(400, 'Invalid request body');
	}

	const email = readEmail(data?.email);
	if (!email) return refuse(400, 'Invalid email address');
	const people = readCount(data.people, MOST_PEOPLE);
	const pieces = people ? null : readPieces(data.items);
	if (!people && !pieces) return refuse(400, 'Invalid items');
	const given = typeof data.name === 'string' ? data.name.trim() : '';
	const name = NAME.test(given) ? given : '';

	if (!isMailConfigured()) {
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
	if (pieces) {
		try {
			items = await lookUp(pieces);
		} catch (error) {
			console.error('The confirmation email was not sent: no catalogue.', error);
			return refuse(502, 'The catalogue is not available');
		}
		if (items.length < pieces.size) return refuse(400, 'Unknown item');
	}

	try {
		await sendMail({
			to: email,
			...(items
				? {
						subject: 'ההזמנה שלך אצל ברבי התקבלה',
						html: (await render(OrderConfirmation, { name, items })).html,
						text: orderText({ name, items })
					}
				: {
						subject: 'ההרשמה שלך לסדנה אצל ברבי התקבלה',
						html: (await render(WorkshopConfirmation, { name, people })).html,
						text: workshopText({ name, people })
					})
		});
	} catch (error) {
		// The reason without the customer's address, which the full error may quote
		const { code, responseCode, command } = error;
		console.error('The confirmation email was not sent.', code ?? error, responseCode, command);
		return refuse(502, 'The email was not sent');
	}

	return json({ success: true });
}
