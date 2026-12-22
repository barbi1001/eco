<script>
	/** Shop front of the home page: doors that open onto the categories of the shop. */
	import { onMount, tick } from 'svelte';
	import { fade } from 'svelte/transition';
	import { goto } from '$app/navigation';
	import { HOME, FADE_MS } from '$lib/boutique/layouts.js';
	import Boutique from '$lib/comonents/shop/Boutique.svelte';
	import Still from '$lib/comonents/shop/Still.svelte';
	import At from '$lib/comonents/shop/At.svelte';
	import WhatsappIcon from '$lib/comonents/shop/WhatsappIcon.svelte';
	import { whatsapp, fitText } from '$lib/comonents/shop/shop.js';
	import closedWide from '$lib/img/home/closed-wide.webp';
	import closedTall from '$lib/img/home/closed-tall.webp';
	import openWide from '$lib/img/home/open-wide.webp';
	import openTall from '$lib/img/home/open-tall.webp';

	const AUTO_OPEN_MS = 30000;

	/** @type {{ items: { name: string, href: string, cta: string }[] }} */
	let { items } = $props();

	let open = $state(false);
	let index = $state(0);
	const current = $derived(items[index] ?? items[0]);

	let front = $state();
	let dock = $state();
	let tall = $state();
	let live = $state(false);
	let scene = $state.raw(null);

	async function mount({ mountHome }, canvas, options) {
		const shown = { open, name: current.name };
		const own = await mountHome(canvas, { ...options, open: shown.open, category: shown.name });
		// Whatever was pressed while the scene was being built happens now.
		if (open !== shown.open) own?.setOpen(open);
		if (current.name !== shown.name) own?.setCategory(current.name);
		return own;
	}

	async function setOpen(value) {
		const focused = document.activeElement;
		open = value;
		scene?.setOpen(value);
		// The pressed button is replaced by another one; keyboard users continue from there.
		await tick();
		if (focused && focused !== document.body && !focused.isConnected) {
			front?.querySelector('.shop-gold')?.focus({ preventScroll: true });
		}
	}
	function step(direction) {
		index = (index + direction + items.length) % items.length;
		scene?.setCategory(current.name, direction);
	}
	function onHit(name) {
		if (name === 'door') setOpen(!open);
		else if (!open) return;
		else if (name === 'prev') step(-1);
		else if (name === 'next') step(1);
		else if (name === 'enter') {
			scene?.spin();
			goto(current.href);
		}
	}

	onMount(() => {
		// On phones the doors open by themselves, so nobody is left facing a closed shop.
		const timer = setTimeout(() => {
			if (tall && !open) setOpen(true);
		}, AUTO_OPEN_MS);
		return () => clearTimeout(timer);
	});

	const arrow = (side) => (D) => ({
		...D.nav,
		x: side * D.nav.x,
		w: D.nav.size * 2.9,
		h: D.nav.size * 2.4
	});
	const handles = (D) => ({
		y: D.door.y + D.door.height * 0.46,
		z: 0.5,
		w: D.door.width * 0.6,
		h: D.door.height * 0.42
	});
</script>

<svelte:head>
	<link rel="preload" href="/MakabiYG.ttf" as="font" type="font/ttf" crossorigin="anonymous" />
</svelte:head>

<main class="front shop" class:open bind:this={front}>
	<Boutique
		layout={HOME}
		load={() => import('$lib/boutique/home.js')}
		{mount}
		{dock}
		{onHit}
		bind:scene
		bind:tall
		bind:live
	>
		{#snippet still()}
			<Still
				wide={closedWide}
				tall={closedTall}
				alt="חזית הבוטיק של ברבי: פפיון ענק עם האות B ושובל פנינים, גגון פסים ושתי דלתות עם ידיות פפיון"
				priority
			/>
			{#if open && !live}
				<!-- When the scene takes over, this stays underneath until the scene has faded in. -->
				<div out:fade={live ? { delay: FADE_MS, duration: 1 } : { duration: 0 }}>
					<Still
						wide={openWide}
						tall={openTall}
						alt="דלתות הבוטיק פתוחות, ובפנים כתר על במת פנינים"
					/>
					<At place={(D) => ({ ...D.sign, z: D.sign.z + 0.4, w: D.sign.width, h: D.sign.height })}>
						<span
							class="shop-lettering sign"
							style:--wide-size={fitText(current.name, HOME.wide.sign)}
							style:--tall-size={fitText(current.name, HOME.tall.sign)}
							aria-hidden="true">{current.name}</span
						>
					</At>
				</div>
			{/if}
		{/snippet}

		{#if open}
			<At place={arrow(1)}>
				<button class="shop-spot" onclick={() => step(-1)} aria-label="לקטגוריה הקודמת"></button>
			</At>
			<At place={arrow(-1)}>
				<button class="shop-spot" onclick={() => step(1)} aria-label="לקטגוריה הבאה"></button>
			</At>
		{:else}
			<At place={handles}>
				<button
					class="shop-spot"
					onclick={() => setOpen(true)}
					aria-label="ידיות הפפיונים, לפתיחת הדלתות"
				></button>
			</At>
		{/if}

		<div class="shop-dock">
			<div class="bar shop-bar shop-paper" bind:this={dock}>
				<h1 class="shop-title">עיצוב אישי ואומנות בטבריה</h1>
				{#if open}
					<p class="count" role="status">
						<span class="sr-only">{current.name},</span>
						{index + 1} מתוך {items.length}
					</p>
					<button class="close" onclick={() => setOpen(false)}>לסגור את הדלתות</button>
					<a class="shop-gold" href={current.href} onclick={() => scene?.spin()}>{current.cta}</a>
				{:else}
					<button class="shop-gold" onclick={() => setOpen(true)}>לפתוח את החנות</button>
				{/if}
				<a
					class="shop-whatsapp"
					href={whatsapp('אשמח לקבוע איתך פגישה ליצירת תכשיט בעיצוב אישי')}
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
	.front {
		--covered: 76px;
		--height: 100vh;
		/* Wall above, floor below: what shows around the still image on unusual window shapes. */
		--backdrop: linear-gradient(#ff83a8 calc(var(--framed) - 8px), #db1f53 0);

		color: #5c0a30;
		font-family: 'Heebo', Arial, sans-serif;
	}
	@supports (height: 100dvh) {
		.front {
			--height: 100dvh;
		}
	}
	.sign {
		font-size: calc((var(--wide-size) * var(--wide) + var(--tall-size) * var(--tall)) * var(--u));
	}
	h1 {
		font-size: 28px;
		white-space: nowrap;
	}
	.count {
		margin: 0;
		font-size: 17px;
		font-weight: 600;
		white-space: nowrap;
		color: #6e0f3a;
	}
	.close {
		min-height: 44px;
		padding: 0 6px;
		font-size: 17px;
		white-space: nowrap;
		color: #6e0f3a;
		text-decoration: underline;
		text-underline-offset: 5px;
	}

	/* Small landscape windows and phones held sideways */
	@media (min-aspect-ratio: 9/10) and (max-width: 1100px),
		(min-aspect-ratio: 9/10) and (max-height: 560px) {
		.front {
			--covered: 60px;
		}
		h1 {
			font-size: 20px;
		}
		.count,
		.close {
			font-size: 15px;
		}
	}
	/* Not enough room for the title next to the open shop's controls */
	@media (min-aspect-ratio: 9/10) and (max-width: 960px) {
		.open h1 {
			position: absolute;
			clip-path: inset(50%);
		}
	}
	@media (min-aspect-ratio: 9/10) and (max-width: 620px) {
		h1 {
			position: absolute;
			clip-path: inset(50%);
		}
	}

	/* Portrait: the title goes above the buttons */
	@media (max-aspect-ratio: 9/10) {
		.front {
			--covered: 134px;
		}
		.bar {
			display: grid;
			grid-template-columns: auto auto 1fr;
			grid-template-areas:
				'title title count'
				'whatsapp action action';
			padding: 12px 12px 14px;
			border-radius: 26px;
		}
		h1 {
			grid-area: title;
			align-self: center;
			min-height: 28px;
			padding-inline-start: 5px;
			font-size: clamp(14px, 7.2vw - 9px, 24px);
		}
		.count {
			grid-area: count;
			justify-self: end;
			padding-inline-end: 5px;
			font-size: 14px;
		}
		.close {
			display: none;
		}
		.bar .shop-gold {
			grid-area: action;
		}
		.bar .shop-whatsapp {
			grid-area: whatsapp;
		}
	}
</style>
