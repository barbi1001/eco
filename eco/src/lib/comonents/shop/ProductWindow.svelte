<script>
	/** The shop window of one piece: photo cube, price balloon, order button and the details. */
	import { PRODUCT } from '$lib/boutique/layouts.js';
	import Boutique from './Boutique.svelte';
	import Still from './Still.svelte';
	import At from './At.svelte';
	import WhatsappIcon from './WhatsappIcon.svelte';
	import PhotoZoom from './PhotoZoom.svelte';
	import ZoomButton from './ZoomButton.svelte';
	import { whatsapp } from './shop.js';
	import windowWide from '$lib/img/shop/product-wide.webp';
	import windowTall from '$lib/img/shop/product-tall.webp';
	import balloonWide from '$lib/img/shop/balloon-wide.webp';
	import balloonTall from '$lib/img/shop/balloon-tall.webp';
	import pearls from '$lib/img/shop/more-pearl.webp';
	import crown from '$lib/img/shop/more-crown.webp';

	/**
	 * @type {{
	 *   name: string,
	 *   price?: number,
	 *   description?: string,
	 *   photos: ReturnType<typeof import('./shop.js').photoOf>[],
	 *   back: string,
	 *   related?: { name: string, href: string, photo?: ReturnType<typeof import('./shop.js').photoOf> }[],
	 *   ordered?: number,
	 *   onbuy: () => void,
	 *   onfinish: () => void
	 * }}  `ordered` is how many of this piece are in the cart
	 */
	let {
		name,
		price,
		description = '',
		photos,
		back,
		related = [],
		ordered = 0,
		onbuy,
		onfinish
	} = $props();

	const HALF_TURN = Math.PI;
	const label = $derived(price ? `₪${price}` : '');

	let index = $state(0);
	let flat = $state(false);
	let scene = $state.raw(null);
	/** the photo that is looked at up close */
	let zoomed = $state(null);
	const shown = $derived(photos[index]);
	const second = $derived(photos.length > 1 ? photos[(index + 1) % photos.length] : null);

	async function mount({ mountProduct }, canvas, options) {
		const started = index;
		const own = await mountProduct(canvas, {
			...options,
			photos: $state.snapshot(photos),
			index: started,
			price: label,
			onPhoto: (turned) => (index = turned)
		});
		// Whatever was pressed while the scene was being built happens now.
		if (index !== started) own?.show(index);
		return own;
	}
	function show(next) {
		index = next;
		scene?.show(next);
	}
	function buy() {
		scene?.press();
		onbuy();
	}
	function hit(part, photo) {
		if (part === 'buy') buy();
		else if (photos.length) zoomed = photo;
	}
	function endZoom(last) {
		zoomed = null;
		if (last !== index) show(last);
	}

	/** One side of the cube; `quarter` 1 is the side to the right of the front. */
	const face = (quarter) => (D) => {
		const turn = D.cube.turn + (quarter * HALF_TURN) / 2;
		const out = D.cube.size / 2 + 0.012;
		return {
			x: D.x + Math.sin(turn) * out,
			y: D.cube.y,
			z: D.cube.z + Math.cos(turn) * out,
			w: D.cube.size * 0.88,
			h: D.cube.size * 0.88,
			turn
		};
	};
	/** The lower left corner of the photo in front. */
	const corner = (D) => {
		const { x, y, z, h, turn } = face(0)(D);
		const aside = 0.62 - h / 2;
		return {
			x: x + Math.cos(turn) * aside,
			y: y + aside,
			z: z - Math.sin(turn) * aside,
			w: 1,
			h: 1
		};
	};
	const heart = (D) => ({
		x: D.x + D.heart.x,
		y: D.heart.y + 0.08,
		z: D.heart.z + D.heart.size * 0.5,
		w: 1.6,
		h: 0.8
	});
	const button = (D) => ({
		x: D.x + D.buy.x,
		y: D.buy.y + 0.5 * D.buy.size,
		z: D.buy.z,
		w: 4.4 * D.buy.size,
		h: 3.4 * D.buy.size
	});
</script>

<svelte:head>
	<link rel="preload" href="/MakabiYG.ttf" as="font" type="font/ttf" crossorigin="anonymous" />
</svelte:head>

<main class="product shop">
	<Boutique
		layout={PRODUCT}
		load={() => import('$lib/boutique/product.js')}
		{mount}
		narrow
		onHit={hit}
		bind:scene
		bind:flat
	>
		{#snippet still()}
			<Still
				wide={windowWide}
				tall={windowTall}
				alt="חלון הראווה של ברבי: קוביית תמונות על במת פנינים, מתחת לגגון פסים ופפיון עם כתר ושובל פנינים"
				priority
			/>
			{#if shown}
				<At place={face(0)}>
					{#if flat && shown.video}
						<video
							class="photo"
							src={shown.video}
							poster={shown.src}
							autoplay
							muted
							loop
							playsinline
						></video>
					{:else}
						<img class="photo" src={shown.src} alt={name} crossorigin="anonymous" />
					{/if}
				</At>
			{/if}
			{#if second}
				<At place={face(1)}>
					<img class="photo" src={second.src} alt="" crossorigin="anonymous" />
				</At>
			{/if}
			<Still wide={balloonWide} tall={balloonTall} />
			<At place={heart}>
				<span
					class="shop-lettering price-tag"
					style:--size={Math.min(0.62, 2.5 / (label.length || 1))}
					aria-hidden="true">{label}</span
				>
			</At>
		{/snippet}

		<At place={button}>
			<button class="shop-spot buy" onclick={buy} aria-label="להזמנה: {name}"></button>
		</At>
		{#if shown}
			<At place={corner}>
				<div class="lens"><ZoomButton onclick={() => (zoomed = index)} /></div>
			</At>
		{/if}
		{#if photos.length > 1}
			<div class="thumbs" role="group" aria-label="תמונות של {name}">
				{#each photos as photo, i (photo.src)}
					<button
						onclick={() => show(i)}
						aria-label="{photo.video ? 'סרטון' : 'תמונה'} {i + 1} מתוך {photos.length}"
						aria-pressed={i === index}
					>
						<img src={photo.thumb} alt="" />
					</button>
				{/each}
			</div>
		{/if}
		<div class="ordered" role="status">
			{#if ordered}
				<div class="note shop-paper">
					<strong>{ordered > 1 ? `בהזמנה: ${ordered}` : 'נוסף להזמנה'}</strong>
					<button onclick={onfinish}>לסיום ההזמנה</button>
				</div>
			{/if}
		</div>

		{#snippet beside()}
			<svg class="scallop" aria-hidden="true">
				<defs>
					<pattern id="scallop" width="120" height="40" patternUnits="userSpaceOnUse">
						<path d="M1.5 0V8a28.5 28.5 0 0 0 57 0V0z" fill="#ff9dba" />
						<path d="M61.5 0V8a28.5 28.5 0 0 0 57 0V0z" fill="#fbe3c4" />
					</pattern>
				</defs>
				<rect width="100%" height="40" fill="url(#scallop)" />
				<rect width="100%" height="5" fill="#d9ae4e" />
			</svg>
			<section class="card">
				<a class="back" href={back}>
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
					<span>חזרה לתכשיטים</span>
				</a>
				<h1 class="shop-title">{name}</h1>
				{#if label}<p class="price">{label}</p>{/if}
				<div class="pearls" aria-hidden="true"></div>
				{#if description}
					<h2 class="shop-title">מידע נוסף</h2>
					<p class="description">{description}</p>
				{/if}
				<a
					class="chat"
					href={whatsapp(`אשמח לתאם איתך את הפרטים של ${name}`)}
					target="_blank"
					rel="noopener noreferrer"
				>
					<WhatsappIcon /> לתאם פרטים בוואטסאפ
				</a>
			</section>
		{/snippet}
	</Boutique>

	<a
		class="shop-whatsapp"
		href={whatsapp(`אשמח לקבוע איתך פגישה ליצירת תכשיט בעיצוב אישי ובמיוחד בקשר ל${name}`)}
		target="_blank"
		rel="noopener noreferrer"
		aria-label="לכתוב לברבי בוואטסאפ"
	>
		<WhatsappIcon />
	</a>

	<section class="more">
		<h2 class="shop-title">עוד מ־BarB</h2>
		<div class="cards">
			{#each related as piece (piece.href)}
				{@render more(piece.href, piece.name, piece.photo?.src ?? pearls)}
			{/each}
			{@render more('/tachshit-ishi', 'צרי עיצוב משלך', pearls)}
			{@render more('/sadnaot', 'סדנאות', crown)}
		</div>
	</section>

	{#if zoomed !== null}
		<PhotoZoom {photos} {name} index={zoomed} onclose={endZoom} />
	{/if}
</main>

{#snippet more(href, title, image)}
	<a {href}>
		<img src={image} alt="" loading="lazy" />
		<span>
			{title}
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
		</span>
	</a>
{/snippet}

<style>
	.product {
		--screen: 100vh;
		--height: clamp(min(67vw, 640px), var(--screen), 900px);
		--backdrop: #fb7ba0;

		overflow: hidden;
		background: #fff8fb;
		color: #5c0a30;
		font-family: 'Heebo', Arial, sans-serif;
	}
	/* The page scrolls, so the scene must not follow a phone's moving address bar. */
	@supports (height: 100svh) {
		.product {
			--screen: 100svh;
		}
	}
	.photo {
		width: 100%;
		height: 100%;
		border-radius: 3%;
		object-fit: cover;
	}
	.price-tag {
		font-size: calc(var(--size) * var(--u));
	}
	.buy {
		border-radius: 50%;
	}
	.lens {
		--side: clamp(44px, 0.85 * var(--u), 60px);

		display: grid;
		place-content: center;
		width: 100%;
		height: 100%;
	}

	.thumbs {
		--side: clamp(44px, 1.16 * var(--u), 70px);

		position: absolute;
		left: calc(50% - 4.4 * var(--u));
		top: calc(var(--framed) / 2 + 5.75 * var(--u));
		display: flex;
		gap: calc(var(--side) / 6);
		max-width: calc(10 * var(--u));
		padding: 6px;
		overflow-x: auto;
		scrollbar-width: none;
		transform: translate(-50%, -50%);
	}
	.thumbs button {
		flex: none;
		width: var(--side);
		height: var(--side);
		border: 3px solid #d9ae4e;
		border-radius: calc(var(--side) * 0.22);
		overflow: hidden;
		background: #fff8fb;
		box-shadow: 0 6px 14px rgba(110, 15, 58, 0.3);
		transition: transform 0.2s ease;
	}
	.thumbs button[aria-pressed='true'] {
		border-color: #f06;
		transform: translateY(-4px);
	}
	.thumbs img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.ordered {
		position: absolute;
		left: calc(50% + 4.75 * var(--u));
		bottom: 14px;
		transform: translateX(-50%);
	}
	.note {
		display: flex;
		align-items: center;
		gap: 14px;
		padding: 0 22px;
		border-radius: 999px;
		font-size: 17px;
		white-space: nowrap;
		color: #6e0f3a;
	}
	.note button {
		min-height: 44px;
		font-weight: 500;
		color: #b01550;
		text-decoration: underline;
		text-underline-offset: 5px;
	}

	.shop-whatsapp {
		position: fixed;
		z-index: 5;
	}

	.scallop {
		position: relative;
		display: block;
		width: 100%;
		height: 40px;
		margin-top: -4px;
		stroke: #d9ae4e;
		stroke-width: 3;
	}
	.scallop rect {
		stroke: none;
	}

	/* Beside the window and above the order button; a long description scrolls inside. */
	.card {
		--edge: clamp(12px, 0.73 * var(--u), 44px);

		position: absolute;
		top: var(--edge);
		left: calc(50% + 1.5 * var(--u));
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: clamp(5px, 0.19 * var(--u), 12px);
		width: min(9.2 * var(--u), 50% - 1.5 * var(--u) - 20px);
		max-height: calc(var(--framed) / 2 + 2.3 * var(--u) - var(--edge));
		padding: clamp(8px, 0.3 * var(--u), 18px) clamp(18px, 0.56 * var(--u), 34px);
		overflow-y: auto;
		border: 2px solid #d9ae4e;
		border-radius: 15px;
		background: #fff8fb;
		box-shadow: 0 12px 30px rgba(110, 15, 58, 0.28);
	}
	.back,
	.chat {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		font-size: 17px;
		font-weight: 500;
		color: #8e1246;
	}
	.back svg,
	.more a svg {
		width: 20px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	h1 {
		font-size: clamp(26px, 0.76 * var(--u), 46px);
		line-height: 1.15;
		text-wrap: balance;
	}
	.price {
		margin: 0;
		font-family: 'MakabiYG', 'Heebo', sans-serif;
		font-size: clamp(24px, 0.63 * var(--u), 38px);
		line-height: 1.2;
		color: #c2185b;
	}
	.pearls {
		flex: none;
		width: 100%;
		height: 12px;
		background: radial-gradient(
				circle at 7px 5.5px,
				#fff 0,
				#fbe9ed 2.4px,
				#d590a6 4.6px,
				rgba(213, 144, 166, 0) 5.2px
			)
			right 0 top 0 / 15px 12px repeat-x;
	}
	.card h2 {
		font-size: clamp(20px, 0.46 * var(--u), 28px);
	}
	.description {
		margin: 0;
		font-size: clamp(16px, 0.315 * var(--u), 19px);
		line-height: 1.6;
		white-space: pre-line;
	}
	.chat {
		color: #b01550;
		text-decoration: underline;
		text-underline-offset: 5px;
	}
	.chat :global(svg) {
		width: 22px;
	}

	.more {
		display: flex;
		flex-direction: column;
		gap: 24px;
		max-width: 1160px;
		margin: 0 auto;
		padding: 40px 20px 110px;
	}
	.more h2 {
		font-size: 44px;
	}
	.cards {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
		gap: 28px;
	}
	.cards a {
		display: flex;
		flex-direction: column;
		border: 2px solid #d9ae4e;
		border-radius: 15px;
		overflow: hidden;
		background: #fff;
		box-shadow: 0 10px 24px rgba(110, 15, 58, 0.16);
		color: #6e0f3a;
	}
	.cards img {
		width: 100%;
		aspect-ratio: 16 / 10;
		object-fit: cover;
	}
	.cards span {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		margin-top: auto;
		padding: 18px 24px 20px;
		font-family: 'MakabiYG', 'Heebo', sans-serif;
		font-size: 32px;
		line-height: 1.2;
	}
	.more a svg {
		flex: none;
		width: 24px;
	}

	/* Phones held sideways: just enough room for the description itself */
	@media (max-height: 560px) {
		.card h2 {
			display: none;
		}
		.shop-whatsapp {
			left: 14px;
			right: auto;
		}
	}
	/* Phones: the details follow below the window */
	@media (max-aspect-ratio: 9/10), (max-width: 799px) {
		.product {
			--height: clamp(600px, var(--screen), 780px);
		}
		.thumbs {
			left: 50%;
			top: calc(var(--framed) / 2 + 4.63 * var(--u));
			max-width: calc(100% - 20px);
		}
		.shop-whatsapp {
			left: auto;
			right: 12px;
			width: 56px;
			height: 56px;
		}
		/* On the left, clear of the floating WhatsApp button */
		.ordered {
			left: 12px;
			bottom: 12px;
			transform: none;
		}
		.note {
			gap: 10px;
			padding: 0 16px;
			font-size: 15px;
		}
		.card {
			position: static;
			gap: 12px;
			width: auto;
			max-width: 640px;
			max-height: none;
			margin: 0 auto;
			padding: 34px 22px 30px;
			border: 0;
			background: none;
			box-shadow: none;
		}
		.back {
			position: absolute;
			top: 8px;
			right: 8px;
			justify-content: center;
			width: 46px;
			height: 46px;
			border: 2px solid #d9ae4e;
			border-radius: 999px;
			background: #fff8fb;
			box-shadow: 0 12px 30px rgba(110, 15, 58, 0.28);
		}
		.back span {
			position: absolute;
			clip-path: inset(50%);
		}
		h1 {
			font-size: 34px;
		}
		.price {
			font-size: 30px;
		}
		.card h2 {
			display: block;
			font-size: 24px;
		}
		.description {
			font-size: 17px;
		}
		.more {
			gap: 18px;
			max-width: none;
			padding: 24px 22px 110px;
			background: #ffe6ee;
		}
		.more h2 {
			font-size: 34px;
		}
		.cards {
			gap: 18px;
		}
		.cards span {
			padding: 14px 18px 16px;
			font-size: 27px;
		}
	}
</style>
