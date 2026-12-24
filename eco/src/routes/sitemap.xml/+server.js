import * as sitemap from 'super-sitemap';
import { PUBLIC_STRAPI_URL } from '$lib/config/strapi';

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

export const GET = async () => {
  const { categories, itemPairs } = await fetchCategories();

  return await sitemap.response({
    origin: 'https://barbracha.vercel.app',
    // The pages come from src/routes, so none of them has to be added by hand.
    processPaths: (paths) => paths.map((entry) => ({ ...entry, ...PAGES[entry.path] })),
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
