import { json } from '@sveltejs/kit';
import { readEmail, readPieces, readText } from '$lib/server/forms';
import { isMailConfigured } from '$lib/server/mail';
import { deliver } from '$lib/server/notice';
import { lookUp } from '$lib/server/strapi';

/**
 * An order from the shop: saved in Strapi, and told to Barbi in Telegram.
 *
 * `mail` in the answer tells whether the customer can be sent a confirmation, which is
 * asked for separately, from `/api/mail`, so that nobody waits for it.
 */
export async function POST({ request }) {
	const data = await request.json().catch(() => null);
	const name = readText(data?.name);
	const phone = readText(data?.phone, 40);
	const city = readText(data?.city);
	const street = readText(data?.street);
	const notes = readText(data?.notes);
	const written = readText(data?.email);
	const email = readEmail(written);
	const pieces = readPieces(data?.items);
	if (!name || !phone || !pieces) {
		return json({ success: false, error: 'Invalid order' }, { status: 400 });
	}

	const arrived = await deliver(
		{
			customer: name,
			phone,
			city,
			street,
			heaarot: notes,
			...(email && { email }),
			order: [...pieces].map(([item, camut]) => ({ item, camut }))
		},
		async () => [
			`🛍️ יש לי הזמנה חדשה מ-${name}`,
			`טלפון ${phone}`,
			...(written ? [`מייל ${written}`] : []),
			`כתובת ${[street, city].filter(Boolean).join(', ')}`,
			'',
			...(await describe(pieces)),
			...(notes ? ['', `הערות: ${notes}`] : [])
		]
	);
	if (!arrived) {
		return json({ success: false, error: 'The order did not arrive' }, { status: 502 });
	}
	return json({ success: true, mail: isMailConfigured() });
}

/** What was ordered, in words. Without the catalogue there are only numbers to show. */
async function describe(pieces) {
	try {
		const found = await lookUp(pieces);
		const total = found.reduce((sum, { price, quantity }) => sum + price * quantity, 0);
		return [
			...found.map(({ name, quantity }) => `• ${name}${quantity > 1 ? ` × ${quantity}` : ''}`),
			...(found.length < pieces.size ? ['• ותכשיט שכבר לא נמצא בקטלוג'] : []),
			`על סך ${total ? `₪${total.toLocaleString('he-IL')}` : 'שייקבע בתיאום'}`
		];
	} catch (error) {
		console.error('No catalogue for the Telegram message.', error);
		return [...pieces].map(([id, quantity]) => `• תכשיט מספר ${id} × ${quantity}`);
	}
}
