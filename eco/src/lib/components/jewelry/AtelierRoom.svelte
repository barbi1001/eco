<script lang="ts">
	/**
	 * The atelier at the top of the landing page: a bracelet to play with. The name that is
	 * written goes on it, and pressing a jar strings it with those beads.
	 */
	import { onMount } from 'svelte';
	import type { JewelryComponent } from '$lib/types/jewelry';
	import { ATELIER } from '$lib/boutique/studio-layouts.js';
	import {
		SAMPLE_BEADS,
		SAMPLE_NAME,
		SAMPLE_SIGN,
		lettersOf,
		sampleDesign
	} from '$lib/utils/jewelSamples';
	import { hasSavedDesign, leaveWish } from '$lib/utils/designMemory';
	import { whatsapp } from '$lib/comonents/shop/shop.js';
	import Boutique from '$lib/comonents/shop/Boutique.svelte';
	import Still from '$lib/comonents/shop/Still.svelte';
	import At from '$lib/comonents/shop/At.svelte';
	import WhatsappIcon from '$lib/comonents/shop/WhatsappIcon.svelte';
	import atelierWide from '$lib/img/studio/atelier-wide.webp';
	import atelierTall from '$lib/img/studio/atelier-tall.webp';

	const LONGEST = 12;

	let text = $state('');
	let beads = $state.raw(SAMPLE_BEADS[0]);
	const design = $derived(sampleDesign(lettersOf(text).trim() || SAMPLE_NAME, beads));

	let scene = $state.raw<{ update: (design: object) => void } | null>(null);
	/** Without WebGL there is only the still, on which nothing changes */
	let flat = $state(false);
	let dock = $state<HTMLElement>();
	let waiting = $state(false);
	onMount(() => (waiting = hasSavedDesign()));
	$effect(() => scene?.update(design));

	const mount = (
		{ mountAtelier }: typeof import('$lib/boutique/atelier.js'),
		canvas: HTMLCanvasElement,
		options: object
	) =>
		mountAtelier(canvas, {
			...options,
			layout: ATELIER,
			design,
			jars: SAMPLE_BEADS,
			sign: SAMPLE_SIGN
		});

	function onHit(part: string) {
		const pressed = SAMPLE_BEADS.find(({ id }) => part === `jar ${id}`);
		if (pressed) beads = pressed;
	}

	/** Only what the visitor changed goes on to the designer; otherwise it opens as usual. */
	function carry() {
		const name = lettersOf(text).trim();
		if (name || beads !== SAMPLE_BEADS[0]) leaveWish({ text: name, bead: beads.name });
	}

	type Measures = typeof ATELIER.wide;
	/** Which jars a composition has room for, from the frame outwards and right to left */
	const jar = (i: number) => (D: Measures) => {
		const place = D.jars[Math.floor(i / 2)];
		if (!place) return { x: 0, y: 0, w: 0, h: 0 };
		return {
			x: D.x + (i % 2 ? -1 : 1) * place.x,
			y: ((place.h + 0.7) * place.s) / 2,
			z: place.z + place.s * 0.7,
			w: place.s * 1.6,
			h: (place.h + 0.9) * place.s
		};
	};
	const onWall = (side: number) => () => ({ x: side * 7.7, y: 7.2, z: -3, w: 7, h: 4 });
	const beadsOf = ({ name }: JewelryComponent) => name.replace(/^חרוז /, '');
</script>

<div class="atelier">
	<Boutique
		layout={ATELIER}
		load={() => import('$lib/boutique/atelier.js')}
		{mount}
		{dock}
		{onHit}
		bind:scene
		bind:flat
	>
		{#snippet still()}
			<Still
				wide={atelierWide}
				tall={atelierTall}
				alt="צמיד פנינים עם שם באותיות זהב, על קטיפה במסגרת פנינים, ולידו צנצנות של חרוזים"
				priority
			/>
		{/snippet}

		{#each flat ? [] : SAMPLE_BEADS as bead, i (bead.id)}
			<At place={jar(i)}>
				<button
					type="button"
					class="shop-spot jar"
					class:far={i > 3}
					aria-pressed={bead === beads}
					aria-label="לשזור את הצמיד מחרוזי {beadsOf(bead)}"
					onclick={() => (beads = bead)}
				></button>
			</At>
		{/each}

		<div class="on-wall">
			<At place={onWall(1)}>
				<p class="saying shop-title">התכשיט שלך.<br />בעיצוב שלך.</p>
			</At>
			{#if !flat}
				<At place={onWall(-1)}>
					<p class="hint shop-paper shop-title">נוגעים בצנצנת,<br />והחרוזים עולים על הצמיד</p>
				</At>
			{/if}
		</div>

		<div class="heading">
			<div class="pill shop-paper">
				<a href="/">
					<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
					<span>חזרה לחנות</span>
				</a>
				<h1 class="shop-title">מעצבת התכשיטים</h1>
			</div>
		</div>

		<div class="shop-dock">
			<div class="bar shop-bar shop-paper" bind:this={dock}>
				<label for="atelier-name">איזה שם לשזור?</label>
				<input
					id="atelier-name"
					type="text"
					bind:value={text}
					maxlength={LONGEST}
					placeholder={SAMPLE_NAME}
					autocomplete="off"
					enterkeyhint="done"
					onkeydown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
				/>
				<a class="shop-gold" href="/customjewelry" onclick={carry}>להמשיך לעצב</a>
				<a
					class="shop-whatsapp"
					href={whatsapp('אשמח להתייעץ איתך על תכשיט בעיצוב אישי')}
					target="_blank"
					rel="noopener noreferrer"
					aria-label="לכתוב לברבי בוואטסאפ"
				>
					<WhatsappIcon />
				</a>
				{#if waiting}
					<a class="saved" href="/customjewelry">לחזור לעיצוב השמור שלך</a>
				{/if}
			</div>
		</div>
	</Boutique>
</div>

<style>
	.atelier {
		--covered: 76px;
		--height: 100vh;
		--backdrop: linear-gradient(#ee7f9b calc(var(--framed) * 0.8), #b8135a 0);
	}
	@supports (height: 100dvh) {
		.atelier {
			--height: 100dvh;
		}
	}

	.on-wall p {
		position: absolute;
		top: 50%;
		left: 50%;
		text-align: center;
		white-space: nowrap;
		transform: translate(-50%, -50%);
	}
	.saying {
		font-size: calc(var(--u) * 1.06);
		line-height: 1.12;
		color: #fffaf3;
		text-shadow:
			0 0.05em 0 #8e0b45,
			0 0 0.09em #8e0b45,
			0 0.06em 0.3em rgba(92, 10, 48, 0.9);
	}
	.hint {
		padding: 0.5em 1.1em 0.6em;
		border-radius: 1em;
		font-size: calc(var(--u) * 0.5);
		line-height: 1.3;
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

	.bar {
		gap: 16px;
		padding-inline: 26px 10px;
	}
	label {
		font-size: 18px;
		font-weight: 700;
		white-space: nowrap;
		color: #6e0f3a;
	}
	input {
		width: 210px;
		min-height: 50px;
		padding: 6px 18px;
		border: 2px solid #c06f8f;
		border-radius: 999px;
		background: #fff;
		font: inherit;
		font-size: 22px;
		font-weight: 600;
		color: #5c0a30;
	}
	input:focus {
		border-color: #b01550;
		box-shadow: 0 0 0 4px #f3dc8c;
		outline: none;
	}
	input::placeholder {
		font-weight: 400;
		color: #8a4f69;
	}
	/* In the corner across from the WhatsApp button */
	.saved {
		position: absolute;
		left: 24px;
		bottom: 22px;
		display: flex;
		align-items: center;
		min-height: 48px;
		padding: 0 22px;
		border: 2px solid #d9ae4e;
		border-radius: 999px;
		background: #fff8fb;
		box-shadow: 0 12px 30px rgba(110, 15, 58, 0.28);
		font-size: 17px;
		font-weight: 600;
		white-space: nowrap;
		color: #b01550;
	}

	/* Small landscape windows and phones held sideways */
	@media (min-aspect-ratio: 9/10) and (max-width: 1100px),
		(min-aspect-ratio: 9/10) and (max-height: 560px) {
		.atelier {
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
		label {
			font-size: 16px;
		}
		input {
			width: 150px;
			min-height: 44px;
			font-size: 18px;
		}
		/* The bar needs the whole width, so it goes to the top corner */
		.saved {
			bottom: calc(var(--height) - 60px);
			left: 12px;
			min-height: 44px;
			font-size: 15px;
		}
	}
	@media (min-aspect-ratio: 9/10) and (max-width: 960px) {
		.pill span {
			display: none;
		}
	}

	/* Portrait: the name above the way on, and the wall belongs to the bracelet */
	@media (max-aspect-ratio: 9/10) {
		.atelier {
			--covered: 152px;
		}
		.on-wall,
		.far {
			display: none;
		}
		/* Between the canopy and the frame */
		.heading {
			top: calc(var(--framed) / 2 + (var(--look) - 11.1) * var(--u));
			right: 10px;
			left: 10px;
			display: flex;
			justify-content: center;
			transform: translateY(-50%);
		}
		.pill {
			gap: 2px;
			padding: 0 2px 0 20px;
		}
		.pill span {
			display: none;
		}
		h1 {
			font-size: 24px;
		}
		.bar {
			display: grid;
			grid-template-columns: auto 1fr auto;
			gap: 10px;
			padding: 10px 12px 13px;
			border-radius: 28px;
		}
		label {
			padding-inline-start: 6px;
			font-size: 17px;
		}
		input {
			grid-column: 2 / -1;
			width: 100%;
			min-height: 48px;
		}
		.bar .shop-gold {
			grid-column: 1 / 3;
		}
		.saved {
			position: static;
			grid-column: 1 / -1;
			justify-content: center;
			min-height: 44px;
			background: none;
			box-shadow: none;
			font-size: 16px;
		}
		.atelier:has(.saved) {
			--covered: 206px;
		}
	}
</style>
