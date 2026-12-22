<script>
	/** The showroom of one category: one piece at a time in a pearl frame, arrows to the others. */
	import { goto } from '$app/navigation';
	import { CATEGORY } from '$lib/boutique/layouts.js';
	import Boutique from './Boutique.svelte';
	import Still from './Still.svelte';
	import At from './At.svelte';
	import WhatsappIcon from './WhatsappIcon.svelte';
	import { whatsapp, fitText } from './shop.js';
	import roomWide from '$lib/img/shop/category-wide.webp';
	import roomTall from '$lib/img/shop/category-tall.webp';

	/**
	 * @type {{
	 *   name: string,
	 *   pieces: { name: string, href: string, price?: number, photo?: ReturnType<typeof import('./shop.js').photoOf> }[]
	 * }}
	 */
	let { name, pieces } = $props();

	let index = $state(0);
	const at = (i) => pieces[(i + pieces.length) % pieces.length];
	const current = $derived(at(index));
	const several = $derived(pieces.length > 1);
	const signText = $derived(current?.name ?? 'בקרוב');
	/** What the side frames show: the piece before and the piece after, on the right and left. */
	const around = $derived(several ? [at(index - 1), at(index + 1)] : []);

	let dock = $state();
	let flat = $state(false);
	let scene = $state.raw(null);

	const shown = () => ({
		name: signText,
		photo: current?.photo?.src,
		video: current?.photo?.video,
		previous: around[0]?.photo?.src,
		next: around[1]?.photo?.src
	});

	async function mount({ mountCategory }, canvas, options) {
		const started = index;
		const own = await mountCategory(canvas, { ...options, piece: shown() });
		// Whatever was pressed while the scene was being built happens now.
		if (index !== started) own?.show(shown());
		return own;
	}
	function step(direction) {
		if (several) index = (index + direction + pieces.length) % pieces.length;
		scene?.show(shown(), direction);
	}
	function onHit(part) {
		if (part === 'prev') step(-1);
		else if (part === 'next') step(1);
		else if (part === 'item' && current) goto(current.href);
	}
	function onDrag(dx, done) {
		// Right to left: pulling the scene to the right brings in what comes next, from the left.
		if (done && Math.abs(dx) > 40) step(Math.sign(dx));
	}

	const arrow = (side) => (D) => ({
		x: side * D.nav.x,
		y: D.nav.y - D.nav.size * 1.1,
		z: D.nav.z,
		w: D.nav.size * 2.7,
		h: D.nav.size * 4
	});
	const frame = (D) => ({ ...D.frame, z: D.frame.z + 0.07 });
	const side = (s) => (D) => ({
		...D.side,
		x: s * D.side.x,
		z: D.side.z + 0.07,
		turn: -s * D.side.turn
	});
	const sign = (D) => ({ ...D.sign, z: D.sign.z + 0.4, w: D.sign.width, h: D.sign.height });
</script>

<svelte:head>
	<link rel="preload" href="/MakabiYG.ttf" as="font" type="font/ttf" crossorigin="anonymous" />
</svelte:head>

<main class="room shop">
	<Boutique
		layout={CATEGORY}
		load={() => import('$lib/boutique/category.js')}
		{mount}
		{dock}
		{onHit}
		{onDrag}
		bind:scene
		bind:flat
	>
		{#snippet still()}
			<Still
				wide={roomWide}
				tall={roomTall}
				alt="מסגרת פנינים עם כתר על במה, מול קיר סאטן ורוד מרופד"
				priority
			/>
			{#if current?.photo}
				<At place={frame}>
					{#if flat && current.photo.video}
						<video
							class="photo"
							src={current.photo.video}
							poster={current.photo.src}
							autoplay
							muted
							loop
							playsinline
						></video>
					{:else}
						<img class="photo" src={current.photo.src} alt={current.name} crossorigin="anonymous" />
					{/if}
				</At>
			{/if}
			{#each around as piece, i}
				{#if piece.photo}
					<At place={side(i ? -1 : 1)}>
						<img class="photo" src={piece.photo.src} alt="" crossorigin="anonymous" />
					</At>
				{/if}
			{/each}
			<At place={sign}>
				<span
					class="shop-lettering sign"
					style:--wide-size={fitText(signText, CATEGORY.wide.sign)}
					style:--tall-size={fitText(signText, CATEGORY.tall.sign)}
					aria-hidden="true">{signText}</span
				>
			</At>
		{/snippet}

		{#if several}
			<At place={arrow(1)}>
				<button class="shop-spot" onclick={() => step(-1)} aria-label="לתכשיט הקודם"></button>
			</At>
			<At place={arrow(-1)}>
				<button class="shop-spot" onclick={() => step(1)} aria-label="לתכשיט הבא"></button>
			</At>
		{/if}

		<div class="heading">
			<div class="pill shop-paper">
				<a href="/">
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
					<span>חזרה לחנות</span>
				</a>
				<h1 class="shop-title">{name}</h1>
			</div>
		</div>

		<div class="shop-dock">
			<div class="bar shop-bar shop-paper" bind:this={dock}>
				{#if current}
					<p class="sr-only" role="status">
						{current.name}{several ? `, ${index + 1} מתוך ${pieces.length}` : ''}
					</p>
					{#if current.price}<span class="price">₪{current.price}</span>{/if}
					{#if several}
						<span class="count" aria-hidden="true">{index + 1} מתוך {pieces.length}</span>
					{/if}
					<a class="shop-gold" href={current.href} aria-label="לתכשיט: {current.name}">לתכשיט</a>
				{:else}
					<p class="empty">תכשיטים חדשים בדרך לכאן</p>
					<a class="shop-gold" href="/tachshit-ishi">צרי עיצוב משלך</a>
				{/if}
				<a
					class="shop-whatsapp"
					href={whatsapp(
						current
							? `אשמח לשמוע עוד על ${current.name}`
							: 'אשמח לקבוע איתך פגישה ליצירת תכשיט בעיצוב אישי'
					)}
					target="_blank"
					rel="noopener noreferrer"
					aria-label="לכתוב לברבי בוואטסאפ"
				>
					<WhatsappIcon />
				</a>
			</div>
		</div>
	</Boutique>
</main>

<style>
	.room {
		--covered: 76px;
		--height: 100vh;
		/* Wall above, floor below: what shows around the still image on unusual window shapes. */
		--backdrop: linear-gradient(#ee7f9b calc(var(--framed) * 0.8), #ee6f84 0);

		color: #5c0a30;
		font-family: 'Heebo', Arial, sans-serif;
	}
	@supports (height: 100dvh) {
		.room {
			--height: 100dvh;
		}
	}

	/* The arch of the frames: straight sides and a half circle on top */
	.photo {
		width: 100%;
		height: 100%;
		border-radius: calc(var(--w) * var(--u) / 2) calc(var(--w) * var(--u) / 2) 0 0;
		object-fit: cover;
	}
	.sign {
		font-size: calc((var(--wide-size) * var(--wide) + var(--tall-size) * var(--tall)) * var(--u));
	}

	.heading {
		position: absolute;
		top: 24px;
		right: 24px;
	}
	.pill {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 5px 8px 5px 26px;
		border-radius: 999px;
	}
	.pill a {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-width: 44px;
		min-height: 44px;
		padding: 0 8px;
		border-radius: 999px;
		font-size: 17px;
		font-weight: 500;
		white-space: nowrap;
		color: #8e1246;
	}
	.pill svg {
		width: 20px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	h1 {
		font-size: 32px;
	}
	.price {
		padding-inline-start: 14px;
		font-family: 'MakabiYG', 'Heebo', sans-serif;
		font-size: 34px;
		line-height: 1.2;
		white-space: nowrap;
		color: #6e0f3a;
	}
	.count {
		font-size: 17px;
		font-weight: 600;
		white-space: nowrap;
		color: #6e0f3a;
	}
	.empty {
		margin: 0;
		padding-inline-start: 14px;
		font-size: 17px;
		font-weight: 600;
	}
	.bar {
		padding-inline-end: 10px;
	}

	/* Small landscape windows and phones held sideways */
	@media (min-aspect-ratio: 9/10) and (max-width: 1100px),
		(min-aspect-ratio: 9/10) and (max-height: 560px) {
		.room {
			--covered: 60px;
		}
		.heading {
			top: 10px;
			right: 12px;
		}
		.pill {
			gap: 6px;
			padding: 1px 6px 1px 18px;
		}
		.pill a {
			font-size: 15px;
		}
		h1 {
			font-size: 22px;
		}
		.price {
			font-size: 26px;
		}
		.count {
			font-size: 15px;
		}
	}
	@media (min-aspect-ratio: 9/10) and (max-width: 960px) {
		.pill span {
			display: none;
		}
	}

	/* Portrait: the name of the category hangs between the canopy and the arrows */
	@media (max-aspect-ratio: 9/10) {
		.room {
			--covered: 90px;
		}
		.heading {
			top: calc(var(--framed) / 2 + (var(--look) - 14.35) * var(--u));
			left: 12px;
			right: 12px;
			display: flex;
			justify-content: center;
			transform: translateY(-50%);
		}
		.pill {
			gap: 4px;
			max-width: 100%;
			padding: 1px 4px 1px 24px;
			border-radius: 24px;
		}
		.pill span {
			display: none;
		}
		h1 {
			font-size: clamp(20px, 6.9vw, 27px);
			line-height: 1;
		}
		.bar {
			padding: 8px 8px 11px;
			border-radius: 37px;
		}
		.price {
			padding: 0 4px;
			font-size: clamp(21px, 6.9vw, 27px);
		}
		.count {
			font-size: 14px;
		}
		@media (max-width: 359px) {
			.count {
				display: none;
			}
		}
		.shop-whatsapp {
			order: -1;
		}
		.shop-gold {
			flex: 1;
		}
	}
</style>
