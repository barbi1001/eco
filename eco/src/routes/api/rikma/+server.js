import { json } from '@sveltejs/kit';
import { FIELD, readEmail, readText } from '$lib/server/forms';
import { deliver } from '$lib/server/notice';

/**
 * A request for an embroidery: saved in Strapi next to the orders, as one line with the
 * embroidery instead of a piece, and told to Barbi in Telegram.
 */
export async function POST({ request }) {
	const data = await request.json().catch(() => null);
	const name = readText(data?.name);
	const phone = readText(data?.phone, 40);
	const notes = readText(data?.notes);
	const written = readText(data?.email);
	const email = readEmail(written);
	if (!name || !phone) {
		return json({ success: false, error: 'Invalid request' }, { status: 400 });
	}

	const wish = ['בקשה לרקמה', notes].filter(Boolean).join(': ').slice(0, FIELD);
	const arrived = await deliver(
		{
			customer: name,
			phone,
			heaarot: wish,
			...(email && { email }),
			order: [{ heaara: wish, camut: 1 }]
		},
		() => [
			`🧵 יש לי בקשה חדשה לרקמה מ-${name}`,
			`טלפון ${phone}`,
			...(written ? [`מייל ${written}`] : []),
			...(notes ? ['', `מה לרקום: ${notes}`] : [])
		]
	);
	if (!arrived) {
		return json({ success: false, error: 'The request did not arrive' }, { status: 502 });
	}
	return json({ success: true });
}
