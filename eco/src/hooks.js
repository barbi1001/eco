import { plainPath } from '$lib/i18n/languages.js';

/** `/en/sadnaot` is the page `/sadnaot`; the language stays in `url` for whoever needs it. */
export const reroute = ({ url }) => plainPath(url.pathname);
