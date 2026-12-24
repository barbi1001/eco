import { loadTexts } from '$lib/i18n';
import { shownLanguage } from '$lib/i18n/languages.js';

let ìsStatic = import.meta.env.VITE_STATIC || undefined
	
  export const prerender = false;

/** The language of the page and its texts, for `$lib/i18n`. */
export async function load({ url, route }) {
	const language = shownLanguage(url.pathname, route.id);
	return { language, t: await loadTexts(language) };
}
