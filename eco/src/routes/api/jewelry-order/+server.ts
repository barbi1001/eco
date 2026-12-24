import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { readEmail, readText } from '$lib/server/forms';
import { addEntry, hasStrapiToken, STRAPI_URL, strapiHeaders } from '$lib/server/strapi';
import { sendTelegramMessage, sendTelegramPhoto } from '$lib/server/telegram';

/**
 * An order from the jewelry designer: saved in Strapi with the picture of the design, and
 * told to Barbi in Telegram. As in `/api/order`, each of the two is tried whatever happens
 * to the other, and the order has arrived when one of them worked.
 */

const COLLECTION = 'custom-jewelry-orders';
const PATIENCE_MS = 10_000;
const MAX_LINES = 80;

function readPicture(value: unknown): Blob | null {
	const [, type, base64] =
		/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/.exec(typeof value === 'string' ? value : '') ??
		[];
	return base64 ? new Blob([Buffer.from(base64, 'base64')], { type }) : null;
}

/** An outdated token is refused even where none is needed, see `addEntry`. */
async function ask(path: string, options: RequestInit, type: Record<string, string> = {}) {
	const send = (headers: HeadersInit) =>
		fetch(`${STRAPI_URL}/api/${path}`, {
			...options,
			headers,
			signal: AbortSignal.timeout(PATIENCE_MS)
		});
	const response = await send(strapiHeaders(type));
	const answer = response.status === 401 && hasStrapiToken() ? await send(type) : response;
	if (!answer.ok) throw new Error(`Strapi answered ${answer.status} to ${path}`);
	return answer.json();
}

async function attach(picture: Blob, name: string, order: number) {
	const form = new FormData();
	form.append('files', picture, name);
	const [file] = await ask('upload', { method: 'POST', body: form });
	await ask(
		`${COLLECTION}/${order}`,
		{ method: 'PUT', body: JSON.stringify({ data: { design_preview: file.id } }) },
		{ 'Content-Type': 'application/json' }
	);
}

export const POST: RequestHandler = async ({ request }) => {
	const data = await request.json().catch(() => null);
	const name = readText(data?.customerName);
	const phone = readText(data?.customerPhone, 40);
	const design = data?.designConfiguration;
	if (!name || !phone || !design || typeof design !== 'object') {
		return json({ success: false, error: 'Invalid order' }, { status: 400 });
	}
	const message = readText(data.customerMessage);
	const written = readText(data.customerEmail);
	const email = readEmail(written);
	const city = readText(data.city);
	const street = readText(data.street);
	const text = readText(data.customText);
	const wrist = Number(data.wristCircumference) || 0;
	const total = Number(data.totalPrice) || 0;
	const template = readText(data.templateName) || readText(String(design.templateId ?? ''));
	const pieces: string[] = Array.isArray(data.pieces)
		? data.pieces
				.slice(0, MAX_LINES)
				.map((line: unknown) => readText(line, 120))
				.filter(Boolean)
		: [];

	const order = await addEntry(COLLECTION, {
		customer_name: name,
		customer_phone: phone,
		design_configuration: design,
		total_price: total,
		order_status: 'pending',
		order_date: new Date().toISOString(),
		...(message && { customer_message: message }),
		...(email && { customer_email: email }),
		...(city && { city }),
		...(street && { street }),
		...(wrist && { wrist_circumference: wrist }),
		...(text && { custom_text: text })
	}).then(
		(id) => ({ id }),
		(error) => {
			console.error('Not saved in Strapi.', error);
			return null;
		}
	);

	const picture = readPicture(data.previewImageBlob);
	const file = `design-${order?.id ?? Date.now()}.${picture?.type.split('/')[1] ?? 'jpeg'}`;
	const notice = [
		`💎 יש לי הזמנה חדשה מהמעצבת מ-${name}`,
		`טלפון ${phone}`,
		...(written ? [`מייל ${written}`] : []),
		...(street || city ? [`כתובת: ${[street, city].filter(Boolean).join(', ')}`] : []),
		'',
		`${template}, ₪${total}`,
		...(wrist ? [`היקף יד: ${wrist} ס"מ`] : []),
		...(text ? [`הכיתוב: ${text}`] : []),
		...pieces.map((line) => `• ${line}`),
		...(message ? ['', `הערות: ${message}`] : []),
		'',
		order
			? `כדאי להיכנס ולבדוק בלינק ${STRAPI_URL}/admin/content-manager/collectionType/api::custom-jewelry-order.custom-jewelry-order/${order.id ?? ''}`
			: '⚠️ הפרטים לא נשמרו באתר. כדאי לשמור את ההודעה הזו.'
	].join('\n');

	const [told] = await Promise.all([
		sendTelegramMessage(notice),
		picture && sendTelegramPhoto(picture, `העיצוב של ${name}`, file),
		picture &&
			order?.id &&
			attach(picture, file, order.id).catch((error) =>
				console.error('The picture was not attached to the order.', error)
			)
	]);
	if (!order && !told) {
		return json({ success: false, error: 'The order did not arrive' }, { status: 502 });
	}
	return json({ success: true });
};
