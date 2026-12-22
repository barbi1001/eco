/** What the forms of the shop send to the server, read with suspicion. */

const MAX_PIECES = 50;
const MAX_QUANTITY = 999;

export const EMAIL = /^[^\s@,;:<>()[\]"\\]+@[^\s@,;:<>()[\]"\\]+\.[^\s@,;:<>()[\]"\\.]{2,}$/;

/** The most that fits in one of Strapi's text fields. */
export const FIELD = 255;

/** Text of a sensible length, empty when it is anything else. */
export const readText = (value, max = FIELD) =>
	typeof value === 'string' ? value.trim().slice(0, max) : '';

/** An address that can be written to, or an empty text. */
export function readEmail(value) {
	const email = readText(value, FIELD);
	return email.length < FIELD && EMAIL.test(email) ? email : '';
}

/** A whole number from 1 to `max`, or null. */
export const readCount = (value, max) =>
	Number.isInteger(value) && value >= 1 && value <= max ? value : null;

/** The quantity of each piece by its id, or null when the list makes no sense. */
export function readPieces(items) {
	if (!Array.isArray(items) || !items.length || items.length > MAX_PIECES) return null;
	const pieces = new Map();
	for (const item of items) {
		const id = readCount(item?.id, Number.MAX_SAFE_INTEGER);
		const quantity = readCount(item?.quantity, MAX_QUANTITY);
		if (!id || !quantity || pieces.has(id)) return null;
		pieces.set(id, quantity);
	}
	return pieces;
}
