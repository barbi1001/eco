<script lang="ts">
	/**
	 * The room where the jewel is designed: the jewel in its frame, and beside it (under it
	 * on phones) a paper with the controls. Its places are buttons over the scene.
	 */
	import type { Snippet } from 'svelte';
	import type { JewelryComponent, JewelryTemplate } from '$lib/types/jewelry';
	import { BENCH, jewelSpot } from '$lib/boutique/studio-layouts.js';
	import { slotsOf, frameOf, isBracelet, type Slot } from '$lib/utils/jewelLayout';
	import { prepareSvgForRendering } from '$lib/utils/svgSanitizer';
	import { SAMPLE_BEADS } from '$lib/utils/jewelSamples';
	import Boutique from '$lib/comonents/shop/Boutique.svelte';
	import Still from '$lib/comonents/shop/Still.svelte';
	import At from '$lib/comonents/shop/At.svelte';
	import benchWide from '$lib/img/studio/bench-wide.webp';
	import benchTall from '$lib/img/studio/bench-tall.webp';

	let {
		template,
		placed,
		wrist,
		selected,
		onselect,
		children
	}: {
		template: JewelryTemplate;
		placed: Map<string, JewelryComponent>;
		wrist: number;
		/** the place that is being filled */
		selected?: string;
		/** without it the jewel is only looked at, and can be turned */
		onselect?: (id: string) => void;
		children: Snippet;
	} = $props();

	let scene = $state.raw<{ update: (design: object) => void } | null>(null);
	let live = $state(false);
	let tall = $state<boolean>();
	let panel = $state<HTMLElement>();
	let covered = $state(0);

	const slots = $derived(slotsOf(template, placed, wrist));
	const design = $derived({
		template,
		placed,
		wrist,
		selected: onselect && selected,
		marks: Boolean(onselect)
	});
	$effect(() => scene?.update(design));

	const mount = (
		{ mountAtelier }: typeof import('$lib/boutique/atelier.js'),
		canvas: HTMLCanvasElement,
		options: object
	) =>
		mountAtelier(canvas, {
			...options,
			layout: BENCH,
			design,
			// From the frame outwards, right to left
			jars: [SAMPLE_BEADS[0], SAMPLE_BEADS[1], SAMPLE_BEADS[2], SAMPLE_BEADS[3]]
		});

	const place = (slot: Slot) => (D: typeof BENCH.wide) => {
		const spot = jewelSpot(D);
		const frame = frameOf(template);
		const k = spot.size / frame.half;
		const size = Math.max(0.86, slot.r * 2 * k);
		return {
			x: spot.x + (slot.x - frame.x) * k,
			y: spot.y + (frame.y - slot.y) * k - (slot.hangs ? slot.r * k * 1.22 : 0),
			z: spot.z,
			w: size,
			h: size
		};
	};
	const around = (D: typeof BENCH.wide) => {
		const { x, y, z, size } = jewelSpot(D);
		return { x, y, z, w: size * 2, h: size * 2 };
	};
	const KIND = { bead: 'חרוז', charm: 'קסם', pendant: 'תליון', chain: 'שרשרת' };
	const nameOf = (slot: Slot, i: number) => {
		const piece = placed.get(slot.id);
		const what = piece?.letterValue ? `האות ${piece.letterValue}` : piece?.name;
		return `מקום ${i + 1}, ${what ?? `ריק: ${KIND[slot.type]}`}`;
	};
</script>

<div class="room" style:--panel={covered ? `${covered}px` : undefined}>
	<Boutique
		layout={BENCH}
		load={() => import('$lib/boutique/atelier.js')}
		{mount}
		dock={tall ? panel : undefined}
		narrow
		bind:scene
		bind:live
		bind:tall
	>
		{#snippet still()}
			<Still wide={benchWide} tall={benchTall} priority />
			{#if !live}
				{#if isBracelet(template)}
					<At place={around}><span class="string"></span></At>
				{/if}
				{#each slots as slot (slot.id)}
					{@const piece = placed.get(slot.id)}
					{#if piece || onselect}
						<At place={place(slot)}>
							{#if piece}
								<svg class="flat" viewBox="1 1 18 18" aria-hidden="true">
									{@html prepareSvgForRendering(piece.svgElement)}
								</svg>
							{:else}
								<span class="hole" class:selected={slot.id === selected}></span>
							{/if}
						</At>
					{/if}
				{/each}
			{/if}
		{/snippet}

		{#if onselect}
			{#each slots as slot, i (slot.id)}
				<At place={place(slot)}>
					<button
						type="button"
						class="shop-spot"
						aria-label={nameOf(slot, i)}
						aria-pressed={slot.id === selected}
						onclick={() => onselect(slot.id)}
					></button>
				</At>
			{/each}
		{/if}

		{#snippet beside()}
			<div class="panel shop-paper" bind:this={panel} bind:clientHeight={covered}>
				{@render children()}
			</div>
		{/snippet}
	</Boutique>
</div>

<style>
	.room {
		--height: 100vh;
		--backdrop: linear-gradient(#ee7f9b calc(var(--framed) * 0.8), #c91c62 0);

		overflow: hidden;
	}
	@supports (height: 100dvh) {
		.room {
			--height: 100dvh;
		}
	}
	.shop-spot {
		border-radius: 50%;
	}
	.string {
		display: block;
		width: 100%;
		height: 100%;
		border: 3px solid #d9ae4e;
		border-radius: 50%;
	}
	.flat {
		display: block;
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.hole {
		display: block;
		width: 60%;
		height: 60%;
		margin: 20%;
		border: 2px solid #f3dc8c;
		border-radius: 50%;
		background: rgba(255, 157, 187, 0.75);
	}
	.hole.selected {
		box-shadow: 0 0 0 5px #fff3cf;
	}

	.panel {
		position: absolute;
		z-index: 1;
		inset-block: 18px;
		right: 18px;
		display: flex;
		flex-direction: column;
		width: clamp(360px, 34vw, 490px);
		padding: 12px 18px 0;
		border-radius: 26px;
	}
	/* The same condition as NARROW_QUERY: the paper lies under the frame */
	@media (max-aspect-ratio: 9/10), (max-width: 799px) {
		.room {
			--covered: var(--panel, 336px);
		}
		.panel {
			inset: auto 0 0;
			width: 100%;
			max-height: 62%;
			padding: 6px 12px 0;
			border-width: 2px 0 0;
			border-radius: 22px 22px 0 0;
		}
	}
</style>
