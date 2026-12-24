<script>
	import { onMount } from 'svelte';
	import { PUBLIC_STRAPI_URL } from '$lib/config/strapi';
	import { i18n, link, localized } from '$lib/i18n';
	import Seo from '$lib/comonents/Seo.svelte';
	import HomeFront from '$lib/comonents/home/HomeFront.svelte';
	import fallback from '$lib/data/fruntpage.json';

	const text = $derived(i18n.t.home);
	const pages = $derived([
		{ name: text.workshops.name, href: link('/sadnaot'), cta: text.workshops.enter },
		{ name: text.design.name, href: link('/tachshit-ishi'), cta: text.design.enter }
	]);
	const fromCategory = ({ id, attributes }) => {
		const name = localized(attributes, 'name');
		return name ? [{ name, href: link(`/${id}`), cta: text.enter(name) }] : [];
	};

	let categories = $state([]);
	const items = $derived([...pages, ...categories.flatMap(fromCategory)]);

	onMount(async () => {
		try {
			const response = await fetch(`${PUBLIC_STRAPI_URL}/api/categories?populate=%2A`);
			if (!response.ok) throw new Error(`Strapi answered ${response.status}`);
			categories = (await response.json()).data;
		} catch (error) {
			console.error('Categories could not be loaded, using the saved list', error);
			categories = fallback.data;
		}
	});
</script>

<Seo {...text.seo} />

<HomeFront {items} />
