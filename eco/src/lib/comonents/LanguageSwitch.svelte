<script>
	/**
	 * Links to this page in the other languages. Visitors see it once a second language is in
	 * `PUBLISHED`; until then it shows while developing, and inside the unpublished languages.
	 */
	import { dev } from '$app/environment';
	import { page } from '$app/state';
	import { LANGUAGES, PUBLISHED, languageOf, pathIn } from '$lib/i18n/languages.js';
	import { i18n } from '$lib/i18n';

	const current = $derived(languageOf(page.url.pathname));
	const offered = $derived(
		dev || !PUBLISHED.includes(current) ? Object.keys(LANGUAGES) : PUBLISHED
	);
</script>

{#if offered.length > 1}
	<nav class="shop-paper" aria-label={i18n.t.languages} dir="rtl">
		{#each offered as language (language)}
			<a
				href={pathIn(language, page.url.pathname) + page.url.search}
				hreflang={language}
				lang={language}
				aria-current={language === current ? 'true' : undefined}
				data-sveltekit-noscroll
				data-sveltekit-keepfocus
				aria-label={LANGUAGES[language].name}
			>
				<span class="name">{LANGUAGES[language].name}</span>
				<span class="short">{LANGUAGES[language].short}</span>
			</a>
		{/each}
	</nav>
{/if}

<style>
	nav {
		display: flex;
		padding: 0 6px;
		border-radius: 999px;
		font-family: 'Heebo', Arial, sans-serif;
		pointer-events: auto;
	}
	a {
		display: flex;
		align-items: center;
		min-height: 44px;
		padding: 0 10px;
		font-size: 16px;
		font-weight: 500;
		color: #8e1246;
	}
	a[aria-current] {
		font-weight: 700;
		color: #5c0a30;
		text-decoration: underline 2px #d9ae4e;
		text-underline-offset: 7px;
	}
	.short {
		display: none;
	}
	/* Phones, upright and sideways: two letters each, beside the crown and not over it */
	@media (max-height: 560px), (max-width: 599px) {
		nav {
			padding: 0 4px;
		}
		a {
			justify-content: center;
			min-width: 32px;
			min-height: 40px;
			padding: 0 5px;
			font-size: 14px;
		}
		.name {
			display: none;
		}
		.short {
			display: inline;
		}
	}
</style>
