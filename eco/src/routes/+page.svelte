<script>
	import { onMount } from 'svelte';
	import { Head } from 'svead';
	import { PUBLIC_STRAPI_URL } from '$lib/config/strapi';
	import HomeFront from '$lib/comonents/home/HomeFront.svelte';
	import fallback from '$lib/data/fruntpage.json';

	const pages = [
		{ name: 'סדנאות', href: '/sadnaot', cta: 'כניסה לסדנאות' },
		{ name: 'צרי עיצוב משלך', href: '/tachshit-ishi', cta: 'צרי עיצוב משלך' }
	];
	const fromCategory = ({ id, attributes }) => {
		const name = attributes?.name?.trim();
		return name ? [{ name, href: `/${id}`, cta: `כניסה ל${name}` }] : [];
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

<Head
	title="BarB | עיצוב אישי ואומנות בטבריה – סדנאות תכשיטים בצפון ישראל"
	description="ברבי עיצובים – סטודיו לעיצוב אישי ואומנות בטבריה, צפון ישראל. סדנאות עיצוב תכשיטים בהתאמה אישית עם נוף מרהיב לכינרת. גלי את עולם האומנות והיצירה."
	canonical="https://barbracha.vercel.app/"
	openGraph={{
		title: 'BarB | עיצוב אישי ואומנות בטבריה – סדנאות תכשיטים צפון ישראל',
		description:
			'סטודיו לעיצוב אישי ואומנות בטבריה. סדנאות יצירת תכשיטים בעבודת יד עם נוף לכינרת. הצטרפי לחוויה יצירתית ייחודית בצפון ישראל.',
		url: 'https://barbracha.vercel.app/',
		siteName: 'BarB עיצוב אישי ואומנותי',
		image: {
			url: 'https://res.cloudinary.com/barb1/image/upload/v1672529650/%D7%A6%D7%99%D7%9C%D7%95%D7%9D_%D7%9E%D7%A1%D7%9A_20221108_142006_tmkrfo.png',
			width: 1080,
			height: 1080,
			alt: 'ברבי עיצובים – עיצוב אישי ואומנות בטבריה, צפון ישראל'
		}
	}}
/>

<HomeFront {items} />
