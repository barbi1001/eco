import { env } from '$env/dynamic/private';
import { resolveStrapiUrl } from '$lib/config/strapi';

/**
 * Strapi access from the server, with the write token.
 *
 * `VITE_STRAPI_API_TOKEN` is accepted as a fallback for existing deployments,
 * but a write token must never carry a `VITE_` prefix — Vite inlines those into
 * the browser bundle. Rename it to `STRAPI_API_TOKEN` in the hosting env.
 */
export const STRAPI_URL = resolveStrapiUrl(env.STRAPI_URL || env.VITE_STRAPI_URL);

const API_TOKEN = env.STRAPI_API_TOKEN || env.VITE_STRAPI_API_TOKEN;

export function strapiHeaders(extra: Record<string, string> = {}): HeadersInit {
	const headers: Record<string, string> = { ...extra };
	if (API_TOKEN) headers['Authorization'] = `Bearer ${API_TOKEN}`;
	return headers;
}

export function hasStrapiToken(): boolean {
	return Boolean(API_TOKEN);
}

const PATIENCE_MS = 10_000;

/**
 * Adds an entry to a collection and gives its id. Throws when Strapi did not take it.
 *
 * Strapi refuses a request with an outdated token even when every visitor may add to the
 * collection, so such a request is repeated without the token.
 */
export async function addEntry(
	collection: string,
	data: Record<string, unknown>
): Promise<number | null> {
	const post = (headers: HeadersInit) =>
		fetch(`${STRAPI_URL}/api/${collection}`, {
			method: 'POST',
			headers,
			signal: AbortSignal.timeout(PATIENCE_MS),
			body: JSON.stringify({ data })
		});
	const type = { 'Content-Type': 'application/json' };

	let response = await post(strapiHeaders(type));
	if (response.status === 401 && hasStrapiToken()) {
		console.error('Strapi does not accept STRAPI_API_TOKEN, trying without it');
		response = await post(type);
	}
	if (!response.ok) {
		const reason = await response.json().catch(() => null);
		throw new Error(`Strapi answered ${response.status}: ${reason?.error?.message ?? ''}`);
	}
	const answer = await response.json().catch(() => null);
	return answer?.data?.id ?? null;
}

export interface Piece {
	name: string;
	price: number;
	quantity: number;
}

/** The pieces, given as quantities by id, as the catalogue knows them. Others are left out. */
export async function lookUp(quantities: Map<number, number>): Promise<Piece[]> {
	const query = new URLSearchParams({
		'fields[0]': 'name',
		'fields[1]': 'price',
		'pagination[pageSize]': String(quantities.size)
	});
	[...quantities.keys()].forEach((id, i) => query.set(`filters[id][$in][${i}]`, String(id)));

	const response = await fetch(`${STRAPI_URL}/api/items?${query}`, {
		signal: AbortSignal.timeout(PATIENCE_MS)
	});
	if (!response.ok) throw new Error(`Strapi answered ${response.status}`);
	const { data } = await response.json();
	const known = new Map<number, { name?: string; price?: unknown }>(
		data.map(({ id, attributes }: { id: number; attributes: object }) => [id, attributes])
	);
	return [...quantities]
		.filter(([id]) => known.has(id))
		.map(([id, quantity]) => ({
			name: String(known.get(id)?.name ?? '').trim(),
			price: Number(known.get(id)?.price) || 0,
			quantity
		}));
}
