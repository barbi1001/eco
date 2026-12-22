import { json } from '@sveltejs/kit';
import { FIELD, readCount, readEmail, readText } from '$lib/server/forms';
import { isMailConfigured } from '$lib/server/mail';
import { deliver } from '$lib/server/notice';
import { MOST_PEOPLE, WORKSHOP } from '$lib/data/workshop.js';

/**
 * A registration for a workshop: saved in Strapi next to the orders, as one line with the
 * workshop instead of a piece, and told to Barbi in Telegram. `mail` is as in `/api/order`.
 */
export async function POST({ request }) {
	const data = await request.json().catch(() => null);
	const name = readText(data?.name);
	const phone = readText(data?.phone, 40);
	const notes = readText(data?.notes);
	const written = readText(data?.email);
	const email = readEmail(written);
	const people = readCount(data?.people, MOST_PEOPLE);
	if (!name || !phone || !people) {
		return json({ success: false, error: 'Invalid registration' }, { status: 400 });
	}

	const arrived = await deliver(
		{
			customer: name,
			phone,
			heaarot: ['הרשמה לסדנה', notes].filter(Boolean).join(': ').slice(0, FIELD),
			...(email && { email }),
			order: [{ heaara: [WORKSHOP, notes].filter(Boolean).join(': '), camut: people }]
		},
		() => [
			`🎨 יש לי הרשמה חדשה לסדנה מ-${name}`,
			`טלפון ${phone}`,
			...(written ? [`מייל ${written}`] : []),
			`כמה יגיעו: ${people}`,
			...(notes ? ['', `הערות: ${notes}`] : [])
		]
	);
	if (!arrived) {
		return json({ success: false, error: 'The registration did not arrive' }, { status: 502 });
	}
	return json({ success: true, mail: isMailConfigured() });
}
