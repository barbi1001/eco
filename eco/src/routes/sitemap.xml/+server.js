import * as sitemap from 'super-sitemap';
import { PUBLIC_STRAPI_URL } from '$lib/config/strapi';
import { ORIGIN } from '$lib/config/site.js';
import { DEFAULT, PUBLISHED, TRANSLATED, pathIn } from '$lib/i18n/languages.js';

export const prerender = false;

const STRAPI = PUBLIC_STRAPI_URL;

async function fetchCategories() {
  try {
    const res = await fetch(`${STRAPI}/api/categories?populate=items`);
    if (!res.ok) return { categories: [], itemPairs: [] };
    const { data } = await res.json();

    const categories = data.map((c) => [String(c.id)]);
    const itemPairs = data.flatMap((c) =>
      (c.attributes?.items?.data ?? []).map((item) => [String(c.id), String(item.id)])
    );

    return { categories, itemPairs };
  } catch {
    return { categories: [], itemPairs: [] };
  }
}

/** Pages that matter more, or change less, than the default. */
const PAGES = {
  '/bartikun': { changefreq: 'weekly', priority: 0.8 },
  '/customjewelry': { changefreq: 'weekly', priority: 0.8 },
  '/tachshit-ishi': { changefreq: 'weekly', priority: 0.9 },
  '/sadnaot': { changefreq: 'weekly', priority: 0.8 },
  '/sadna': { changefreq: 'monthly', priority: 0.6 },
  '/pele': { changefreq: 'monthly', priority: 0.6 },
  '/rikma': { changefreq: 'monthly', priority: 0.6 }
};

/** Categories and items are the only addresses that are numbers. */
const routeOf = (path) =>
  path.replace(/^\/\d+\/\d+$/, '/[category]/[item]').replace(/^\/\d+$/, '/[category]');

/** A page that is translated is listed once in every published language, each naming the others. */
function inEveryLanguage(entry) {
  if (PUBLISHED.length < 2 || !TRANSLATED.has(routeOf(entry.path))) return [entry];
  const alternates = [
    ...PUBLISHED.map((lang) => ({ lang, path: pathIn(lang, entry.path) })),
    { lang: 'x-default', path: pathIn(DEFAULT, entry.path) }
  ];
  return PUBLISHED.map((lang) => ({ ...entry, path: pathIn(lang, entry.path), alternates }));
}

export const GET = async () => {
  const { categories, itemPairs } = await fetchCategories();

  return await sitemap.response({
    origin: ORIGIN,
    processPaths: (paths) =>
      paths.map((entry) => ({ ...entry, ...PAGES[entry.path] })).flatMap(inEveryLanguage),
    // Without this the whole sitemap fails, because nothing here lists the orders of /admin.
    excludeRoutePatterns: ['^/admin', '^/dev-item-test'],
    paramValues: {
      '/[category]': categories.length ? categories : [['1']],
      '/[category]/[item]': itemPairs.length ? itemPairs : [['1', '7']]
    },
    defaultChangefreq: 'daily',
    defaultPriority: 0.7,
    sort: 'alpha'
  });
};
