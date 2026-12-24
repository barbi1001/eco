<script>
	/**
	 * What search engines and shared links say about a page. Pages in `TRANSLATED` need it,
	 * because app.html's own Hebrew description is left out of them. Its other languages come
	 * from the root layout. A page that is only in Hebrew has svead's `Head` instead, with its
	 * one Hebrew address, also when it is opened as /en/...
	 */
	import { page } from '$app/state';
	import { ORIGIN } from '$lib/config/site.js';
	import { LANGUAGES, pathIn } from '$lib/i18n/languages.js';
	import { i18n } from '$lib/i18n';

	const LOGO =
		'https://res.cloudinary.com/barb1/image/upload/v1672529650/%D7%A6%D7%99%D7%9C%D7%95%D7%9D_%D7%9E%D7%A1%D7%9A_20221108_142006_tmkrfo.png';

	/** @type {{ title: string, description: string, image?: string, imageAlt?: string }} */
	let { title, description, image = LOGO, imageAlt = '' } = $props();
	const address = $derived(ORIGIN + pathIn(i18n.language, page.url.pathname));
</script>

<svelte:head>
	<title>{title}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={address} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="BarB" />
	<meta property="og:locale" content={LANGUAGES[i18n.language].locale} />
	<meta property="og:url" content={address} />
	<meta property="og:title" content={title} />
	<meta property="og:description" content={description} />
	<meta property="og:image" content={image} />
	<meta property="og:image:alt" content={imageAlt} />
	<meta name="twitter:card" content="summary_large_image" />
	<meta name="twitter:title" content={title} />
	<meta name="twitter:description" content={description} />
	<meta name="twitter:image" content={image} />
</svelte:head>
