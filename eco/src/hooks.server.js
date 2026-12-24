import { LANGUAGES, TRANSLATED, shownLanguage } from '$lib/i18n/languages.js';

/** The block of app.html for pages that do not bring a title and a description of their own. */
const DEFAULTS = /<!-- defaults -->[\s\S]*?<!-- \/defaults -->/;

/** @type {import('@sveltejs/kit').Handle} */
export function handle({ event, resolve }) {
	const language = shownLanguage(event.url.pathname, event.route.id);
	return resolve(event, {
		transformPageChunk({ html }) {
			const page = html
				.replace('%lang%', language)
				.replace('%dir%', LANGUAGES[language].dir);
			return TRANSLATED.has(event.route.id) ? page.replace(DEFAULTS, '') : page;
		}
	});
}
