/**
 * The languages of the site and their addresses. Hebrew keeps the addresses it always had;
 * the others live under their own prefix: `/sadnaot` is `/en/sadnaot` and `/ar/sadnaot`.
 *
 * This file is shared by the pages, the server hooks and the sitemap, so it imports nothing.
 */

/** @typedef {'he' | 'en' | 'ar'} Language */

/** @type {Record<Language, { name: string, short: string, dir: 'rtl' | 'ltr', locale: string }>} */
export const LANGUAGES = {
	he: { name: 'עברית', short: 'עב', dir: 'rtl', locale: 'he_IL' },
	en: { name: 'English', short: 'EN', dir: 'ltr', locale: 'en_US' },
	ar: { name: 'العربية', short: 'عر', dir: 'rtl', locale: 'ar_IL' }
};

/** @type {Language} */
export const DEFAULT = 'he';

/**
 * The languages offered to visitors and to search engines. A language that is missing here
 * still opens at its own address, so it can be read and corrected before anyone is sent to it.
 *
 * @type {Language[]}
 */
export const PUBLISHED = ['he'];

/**
 * The routes whose texts all come from the dictionaries. Any other page is shown, and
 * declared, in Hebrew whatever its address says.
 */
export const TRANSLATED = new Set(['/']);

const PREFIX = new RegExp(
	`^/(${Object.keys(LANGUAGES)
		.filter((language) => language !== DEFAULT)
		.join('|')})(?=/|$)`
);

/** The language an address asks for. @returns {Language} */
export const languageOf = (pathname) =>
	/** @type {Language} */ (PREFIX.exec(pathname)?.[1] ?? DEFAULT);

/** The same address without its language: the one the routes know. */
export const plainPath = (pathname) => pathname.replace(PREFIX, '') || '/';

/** The address of a page of the site in a language, whatever language it is given in. */
export function pathIn(language, path) {
	const plain = plainPath(path);
	if (language === DEFAULT) return plain;
	return `/${language}${plain === '/' ? '' : plain}`;
}

/** The language a page is really shown in. @returns {Language} */
export const shownLanguage = (pathname, routeId) =>
	TRANSLATED.has(routeId) ? languageOf(pathname) : DEFAULT;
