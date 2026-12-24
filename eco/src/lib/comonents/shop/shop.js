/** Small helpers shared by the shop pages. */

/**
 * @param {string} text  the message that waits in the chat for the visitor to send
 * @param {string} hello  the greeting before it; `i18n.t.hello` on translated pages
 */
export const whatsapp = (text, hello = 'היי ברבי') =>
	`https://wa.me/972585171519?text=${encodeURIComponent(`${hello}, ${text}`)}`;

/**
 * The files to show for one Strapi media entry: a middle-sized photo and a small one,
 * or, for a video, the video and the still image Cloudinary makes from it. `full` is
 * the sharp photo for looking at it up close.
 *
 * @returns {{ src: string, thumb: string, full: string, video?: string } | null}
 */
export function photoOf(media) {
	const file = media?.attributes;
	if (!file?.url) return null;
	if (file.mime?.startsWith('video/')) {
		const poster = file.url.replace(/\.\w+$/, '.jpg');
		return { src: poster, thumb: poster, full: poster, video: file.url };
	}
	const { medium, small, thumbnail } = file.formats ?? {};
	return {
		src: medium?.url ?? file.url,
		thumb: thumbnail?.url ?? small?.url ?? file.url,
		full: sharpest(file.url)
	};
}

/** The originals weigh up to 3MB; at this size, a fifth of that shows every bead as well. */
const sharpest = (url) =>
	url.replace(
		/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(?=v\d)/,
		'$1c_limit,w_2400,q_auto,f_auto/'
	);

/**
 * The CSS font size, in scene units, that looks like the raised letters of a sign. The
 * scene measures the real letters to fit them; here an average letter has to do, and the
 * lamed, which stands much taller than the rest. A three.js text of size 1 is as big as
 * a CSS font of 100/72.
 */
export function fitText(text, { text: size, maxText, height }) {
	const limit = text.includes('ל') ? Math.min(size, height * 0.46) : size;
	return Math.min((limit * 100) / 72, maxText / Math.max(1, text.length * 0.56));
}

const PATIENCE_MS = 30_000;

/** Sends something to the site's own server. Gives its answer, and throws when it refused. */
export async function post(path, body) {
	const response = await fetch(path, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		signal: AbortSignal.timeout(PATIENCE_MS),
		body: JSON.stringify(body)
	});
	if (!response.ok) throw new Error(`${path} answered ${response.status}`);
	return response.json();
}
