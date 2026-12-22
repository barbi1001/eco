import { error } from '@sveltejs/kit';
import { PUBLIC_STRAPI_URL } from '$lib/config/strapi';

/** @type {import('./$types').PageLoad} */
export async function load({ params, fetch }) {
	const response = await fetch(
		`${PUBLIC_STRAPI_URL}/api/categories/${encodeURIComponent(params.category)}?populate[1]=items.img1`
	);
	if (response.status === 404) error(404, 'הדף לא נמצא');
	if (!response.ok) error(502, 'החנות לא זמינה כרגע, אפשר לנסות שוב עוד רגע');
	const { data } = await response.json();
	if (!data) error(404, 'הדף לא נמצא');
	return { category: data };
}
