<script lang="ts">
	/** The first step: the jewels that can be designed, in the arched frames of the shop. */
	import { onMount } from 'svelte';
	import type { JewelryCategory, JewelryTemplate } from '$lib/types/jewelry';
	import { DesignStep } from '$lib/types/jewelry';
	import { resolveMediaUrl } from '$lib/utils/jewelryHelpers';
	import { whatsapp } from '$lib/comonents/shop/shop.js';
	import WhatsappIcon from '$lib/comonents/shop/WhatsappIcon.svelte';
	import roofWide from '$lib/img/shop/order-roof-wide.webp';
	import roofTall from '$lib/img/shop/order-roof-tall.webp';
	import DesignerSteps from './DesignerSteps.svelte';
	import { pictures, templateKey } from './pictures.svelte';

	let {
		templates,
		loading,
		failed,
		chosen,
		onchoose,
		onretry
	}: {
		templates: JewelryTemplate[];
		loading: boolean;
		failed: boolean;
		/** the template of the design that is being made, if there is one */
		chosen?: string;
		onchoose: (template: JewelryTemplate) => void;
		onretry: () => void;
	} = $props();

	const KINDS: Record<JewelryCategory, string> = {
		bracelet: 'צמידים',
		necklace: 'שרשראות',
		earrings: 'עגילים',
		ring: 'טבעות'
	};
	const kinds = $derived(
		(Object.keys(KINDS) as JewelryCategory[]).filter((kind) =>
			templates.some(({ category }) => category === kind)
		)
	);
	let kind = $state<JewelryCategory | ''>('');
	const order = ({ category, previewImage }: JewelryTemplate) =>
		kinds.indexOf(category) * 2 + (previewImage ? 0 : 1);
	const shown = $derived(
		templates
			.filter(({ category }) => !kind || category === kind)
			.sort((a, b) => order(a) - order(b))
	);

	const picture = (template: JewelryTemplate) =>
		template.previewImage
			? resolveMediaUrl(template.previewImage, 700)
			: pictures.get(templateKey(template));

	let heading: HTMLElement;
	onMount(() => heading.focus({ preventScroll: true }));
</script>

<div class="gallery studio-quilt">
	<div class="booth">
		<picture class="roof">
			<source media="(min-width: 700px)" srcset={roofWide} width="1960" height="414" />
			<img src={roofTall} alt="" width="1080" height="431" />
		</picture>
		<div class="paper shop-paper">
			<DesignerSteps step={DesignStep.TEMPLATE_SELECTION} onstep={() => {}} />
			<h1 class="shop-title" tabindex="-1" bind:this={heading}>איזה תכשיט נעצב?</h1>
			<p class="lead">
				בחרי בסיס, ואחריו חרוזים, קסמים ושם אישי. רואים הכול על התכשיט, והמחיר מתעדכן תוך כדי.
			</p>
			<div class="studio-pearls" aria-hidden="true"></div>

			{#if kinds.length > 1}
				<div class="kinds" role="group" aria-label="סוג התכשיט">
					<button type="button" aria-pressed={!kind} onclick={() => (kind = '')}>הכול</button>
					{#each kinds as id}
						<button type="button" aria-pressed={kind === id} onclick={() => (kind = id)}>
							{KINDS[id]}
						</button>
					{/each}
				</div>
			{/if}

			{#if failed}
				<div class="failure" role="alert">
					<p>התכשיטים לא נטענו. אולי החיבור לאינטרנט נקטע לרגע.</p>
					<button type="button" class="studio-soft" onclick={onretry}>לנסות שוב</button>
				</div>
			{:else}
				<ul aria-busy={loading}>
					{#each shown as template (template.id)}
						<li>
							<button type="button" class="card" onclick={() => onchoose(template)}>
								<span class="studio-arch frame">
									<span class="studio-velvet inside">
										{#if picture(template)}
											<img
												src={picture(template)}
												alt=""
												class:photo={template.previewImage}
												loading="lazy"
											/>
										{/if}
									</span>
								</span>
								<span class="name shop-title">{template.name}</span>
								<span class="price">הבסיס ₪{template.basePrice}</span>
								<span class="shop-gold">
									{template.id === chosen ? 'להמשיך לעצב' : 'לעצב'}
								</span>
							</button>
						</li>
					{:else}
						{#if loading}
							{#each Array(4) as _}
								<li class="card waiting" aria-hidden="true">
									<span class="studio-arch frame"><span class="studio-velvet"></span></span>
								</li>
							{/each}
						{:else}
							<li class="none">תכשיטים חדשים לעיצוב בדרך לכאן.</li>
						{/if}
					{/each}
				</ul>
				{#if loading}<p class="sr-only" role="status">התכשיטים נטענים</p>{/if}
			{/if}

			<a
				class="chat"
				href={whatsapp('יש לי רעיון לתכשיט אישי ואשמח להתייעץ איתך')}
				target="_blank"
				rel="noopener noreferrer"
			>
				<WhatsappIcon /> יש לך רעיון אחר? לכתוב לברבי
			</a>
		</div>
	</div>
</div>

<style>
	.gallery {
		min-height: 100vh;
		padding: 14px 12px 40px;
	}
	.booth {
		position: relative;
		width: min(100%, 1120px);
		margin: auto;
	}
	/* The cloth hangs in front of the paper: the shares are those of BoothForm.svelte */
	.roof {
		position: relative;
		z-index: 2;
		display: block;
		width: calc(100% + 16px);
		margin-inline: -8px;
		margin-bottom: -15%;
		pointer-events: none;
	}
	.roof img {
		display: block;
		width: 100%;
		height: auto;
	}
	.paper {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding: calc(13% + 6px) 16px 26px;
		border-radius: 6px 6px 26px 26px;
	}
	.paper :global(header) {
		width: min(100%, 460px);
	}
	h1 {
		margin-top: 14px;
		font-size: clamp(34px, 9vw, 54px);
		outline: none;
	}
	.lead {
		max-width: 46em;
		margin: 2px 0 12px;
		font-size: 18px;
		line-height: 1.5;
		text-align: center;
		text-wrap: balance;
	}
	.studio-pearls {
		max-width: 620px;
	}
	.kinds {
		display: flex;
		flex-wrap: wrap;
		justify-content: center;
		gap: 8px;
		margin-top: 18px;
	}
	.kinds button {
		min-height: 44px;
		padding: 4px 20px;
		border: 2px solid #ecd3a0;
		border-radius: 999px;
		background: #fff;
		font-weight: 600;
		color: #8e1246;
	}
	.kinds [aria-pressed='true'] {
		border-color: #d9ae4e;
		background: #b01550;
		color: #fff8fb;
	}

	ul {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 230px), 1fr));
		gap: 30px 24px;
		width: 100%;
		margin: 26px 0 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		justify-content: center;
	}
	.card {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		max-width: 300px;
		cursor: pointer;
	}
	.frame {
		width: 100%;
		max-width: 250px;
		aspect-ratio: 5 / 6;
		transition: transform 0.25s ease;
	}
	.inside {
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
	}
	.inside img {
		width: 88%;
		filter: drop-shadow(0 8px 8px rgba(70, 4, 32, 0.45));
	}
	.inside .photo {
		width: 100%;
		height: 100%;
		filter: none;
		object-fit: cover;
	}
	.name {
		margin-top: 14px;
		font-size: 23px;
		line-height: 1.15;
		text-align: center;
		text-wrap: balance;
	}
	.price {
		margin: 4px 0 12px;
		font-size: 17px;
		font-weight: 600;
		color: #b01550;
	}
	.card .shop-gold {
		min-width: 170px;
		margin-top: auto;
	}
	.card:hover .frame {
		transform: translateY(-5px);
	}
	.waiting .frame {
		opacity: 0.45;
		animation: wait 1.4s ease-in-out infinite alternate;
	}
	@keyframes wait {
		to {
			opacity: 0.8;
		}
	}
	.none,
	.failure {
		margin: 26px 0 0;
		font-size: 18px;
		text-align: center;
	}
	.failure p {
		margin: 0 0 12px;
	}
	.chat {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		margin-top: 28px;
		font-weight: 600;
		color: #b01550;
		text-decoration: underline;
		text-underline-offset: 5px;
	}
	.chat :global(svg) {
		width: 24px;
	}

	@media (min-width: 700px) {
		.gallery {
			padding-block: 20px 60px;
		}
		.roof {
			margin-bottom: -7.3%;
		}
		.paper {
			padding: calc(6.4% + 8px) 40px 34px;
		}
		.lead {
			font-size: 19px;
		}
	}
	/* Two in a row on phones, so that the choice is seen at a glance */
	@media (max-width: 699px) {
		.kinds {
			gap: 6px;
		}
		.kinds button {
			padding-inline: 9px;
			font-size: 16px;
		}
		ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			gap: 26px 12px;
		}
		.frame {
			padding: 6px;
		}
		.name {
			margin-top: 10px;
			font-size: 18px;
		}
		.price {
			margin: 3px 0 9px;
			font-size: 15px;
		}
		.card .shop-gold {
			min-width: 0;
			min-height: 44px;
			padding: 3px 16px;
			font-size: 20px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.frame,
		.waiting .frame {
			transition: none;
			animation: none;
		}
	}
</style>
