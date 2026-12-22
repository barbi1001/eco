<script>
	/**
	 * One 3D scene with everything around it. Still images and controls are complete on
	 * their own; the live scene is loaded afterwards and fades in on top of the stills.
	 *
	 * `still` is drawn under the live scene and `children` over it. Both can place HTML in
	 * scene units with `At.svelte`, and both can use these CSS variables: `--u` (one scene
	 * unit), `--framed` (height of the framed view), `--look` (scene height at its middle)
	 * and `--tall` / `--wide` (1 or 0). `beside` follows the scene in the page and can use
	 * them as well. The page sets `--height`, and `--covered` when its
	 * controls cover the bottom of the scene.
	 */
	import { onMount, setContext, untrack } from 'svelte';
	import { TALL_QUERY, NARROW_QUERY, framing } from '$lib/boutique/layouts.js';
	import './controls.css';

	/**
	 * @type {{
	 *   layout: { wide: object, tall: object },
	 *   load: () => Promise<any>,
	 *   mount: (module: any, canvas: HTMLCanvasElement, options: object) => Promise<any>,
	 *   dock?: HTMLElement,
	 *   narrow?: boolean,
	 *   onHit?: (name: string) => void,
	 *   onDrag?: (dx: number, done: boolean) => void,
	 *   scene?: any,
	 *   tall?: boolean,
	 *   live?: boolean,
	 *   flat?: boolean,
	 *   still: import('svelte').Snippet,
	 *   children?: import('svelte').Snippet,
	 *   beside?: import('svelte').Snippet
	 * }}
	 */
	let {
		layout,
		load,
		mount,
		dock,
		/** the page has content beside the scene, so narrow windows get the tall composition */
		narrow = false,
		onHit,
		onDrag,
		scene = $bindable(null),
		/** which composition is shown; unknown until the page runs in a browser */
		tall = $bindable(),
		live = $bindable(false),
		/** no WebGL (or it keeps failing): the stills stay */
		flat = $bindable(false),
		still,
		children,
		beside
	} = $props();

	const query = untrack(() => (narrow ? NARROW_QUERY : TALL_QUERY));
	setContext(
		'boutique',
		untrack(() => ({ layout, query }))
	);

	const frame = untrack(() => {
		const wide = Object.entries(framing(layout.wide));
		const tall = framing(layout.tall);
		return wide.map(([name, value]) => `--w-${name}: ${value}; --t-${name}: ${tall[name]}`);
	}).join('; ');

	let host = $state();
	let attempt = $state(0);

	onMount(() => {
		const media = window.matchMedia(query);
		const update = () => (tall = media.matches);
		update();
		media.addEventListener('change', update);
		return () => media.removeEventListener('change', update);
	});

	/** Loads three.js once the page is idle and runs the scene for as long as the canvas exists. */
	function stage(canvas) {
		let gone = false;
		let own = null;

		async function start() {
			try {
				const module = await load();
				if (gone) return;
				own = await mount(module, canvas, {
					tall,
					host,
					dock,
					onHit,
					onDrag,
					onLost() {
						// Phones drop the context of background tabs: start over on a new canvas.
						live = false;
						if (attempt < 3) attempt += 1;
						else flat = true;
					}
				});
				if (gone) own?.dispose();
				else if (own) {
					scene = own;
					live = true;
				} else flat = true;
			} catch (error) {
				console.error('The 3D scene could not start', error);
				if (!gone) flat = true;
			}
		}

		const idle = window.requestIdleCallback
			? window.requestIdleCallback(start, { timeout: 2500 })
			: setTimeout(start, 200);
		return {
			destroy() {
				gone = true;
				live = false;
				(window.cancelIdleCallback ?? clearTimeout)(idle);
				if (scene === own) scene = null;
				own?.dispose();
			}
		};
	}
</script>

<div class="boutique" class:narrow style={frame}>
	<div class="view" bind:this={host}>
		<div class="space">{@render still()}</div>
		{#if tall !== undefined && !flat}
			{#key `${tall}-${attempt}`}
				<canvas class="scene" class:live aria-hidden="true" use:stage></canvas>
			{/key}
		{/if}
		<div class="space over">{@render children?.()}</div>
	</div>
	{@render beside?.()}
</div>

<style>
	.boutique {
		--tall: 0;
		--wide: calc(1 - var(--tall));
		--width: 100vw;

		/* The framing of the 3D scene, as in `resize` of boutique/stage.js */
		--ratio: calc(var(--w-ratio) * var(--wide) + var(--t-ratio) * var(--tall));
		--reserve: calc(var(--w-reserve) * var(--wide) + var(--t-reserve) * var(--tall));
		--framed: min(var(--height), (var(--height) - var(--covered, 0px)) / (1 - var(--reserve)));
		/* Height of the still image, and what follows from it: see `framing` in layouts.js */
		--overscan: calc(var(--w-overscan) * var(--wide) + var(--t-overscan) * var(--tall));
		--still: calc(min(var(--framed), var(--width) / var(--ratio)) * var(--overscan));
		--units: calc(var(--w-units) * var(--wide) + var(--t-units) * var(--tall));
		--u: calc(var(--still) / var(--units));
		--look: calc(var(--w-look) * var(--wide) + var(--t-look) * var(--tall));
		--tilt: calc(var(--w-tilt) * var(--wide) + var(--t-tilt) * var(--tall));

		position: relative;
	}
	@supports (width: 1cqw) {
		.boutique {
			container-type: inline-size;
			--width: 100cqw;
		}
	}
	@media (max-aspect-ratio: 9/10) {
		.boutique {
			--tall: 1;
		}
	}
	@media (max-width: 799px) {
		.narrow {
			--tall: 1;
		}
	}

	.view {
		position: relative;
		height: var(--height);
		overflow: hidden;
		background: var(--backdrop, #ff83a8);
	}
	/* A CSS camera that matches the one of the scene */
	.space {
		position: absolute;
		inset: 0;
		perspective: calc(var(--still) * (var(--w-eye) * var(--wide) + var(--t-eye) * var(--tall)));
		perspective-origin: 50% calc(var(--framed) / 2);
	}
	.over {
		pointer-events: none;
	}
	.over :global(:is(a, button, .shop-paper)) {
		pointer-events: auto;
	}
	.scene {
		position: absolute;
		inset: 0;
		display: block;
		width: 100%;
		height: 100%;
		opacity: 0;
		transition: opacity 0.6s ease;
		touch-action: pan-y;
	}
	.scene.live {
		opacity: 1;
	}
	@media (prefers-reduced-motion: reduce) {
		.scene {
			transition: none;
		}
	}
</style>
