/**
 * The language of the page that is open. Everything here is reactive in a component:
 *
 *   {i18n.t.home.open}                     a text, from he.js / en.js / ar.js
 *   <a href={link('/sadnaot')}>            a page of the site, in the visitor's language
 *   localized(item.attributes, 'name')     a field that comes from Strapi
 */
import { page } from '$app/state';
import { DEFAULT, LANGUAGES, languageOf, pathIn } from './languages.js';
import he from './he.js';

/** Hebrew is always at hand, as the source of missing texts; the others load when needed. */
const DICTIONARIES = {
	he: async () => he,
	en: async () => complete((await import('./en.js')).default, he),
	ar: async () => complete((await import('./ar.js')).default, he)
};

/** Fills in what a dictionary is missing. */
function complete(texts, source) {
	if (typeof source !== 'object') return texts ?? source;
	const filled = Object.keys(source).map((key) => [key, complete(texts?.[key], source[key])]);
	return { ...texts, ...Object.fromEntries(filled) };
}

/** For the `load` of the root layout. @returns {Promise<typeof he>} */
export const loadTexts = (language) => DICTIONARIES[language]();

export const i18n = {
	/** @returns {import('./languages.js').Language} */
	get language() {
		return page.data.language ?? DEFAULT;
	},
	get direction() {
		return LANGUAGES[this.language].dir;
	},
	/** @returns {typeof he} */
	get t() {
		return page.data.t ?? he;
	}
};

export const link = (path) => pathIn(languageOf(page.url.pathname), path);

/**
 * A text of a Strapi entry in the language of the page: `name_en` or `name_ar` beside
 * `name`, else the `catalogue` of the dictionary, else the Hebrew itself.
 */
export function localized(attributes, field) {
	const hebrew = attributes?.[field]?.trim() ?? '';
	if (i18n.language === DEFAULT) return hebrew;
	return attributes?.[`${field}_${i18n.language}`]?.trim() || i18n.t.catalogue[hebrew] || hebrew;
}
