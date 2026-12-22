<script>
	/**
	 * Places HTML inside the scene. `place` gets the measurements of a composition and
	 * returns, in scene units, the middle of the spot (`x`, `y`, `z`), its size (`w`, `h`)
	 * and its `turn` around the vertical axis in radians.
	 */
	import { getContext } from 'svelte';

	/**
	 * @type {{
	 *   place: (measures: any) => { x?: number, y: number, z?: number, w: number, h: number, turn?: number },
	 *   children: import('svelte').Snippet
	 * }}
	 */
	let { place, children } = $props();
	const { layout } = getContext('boutique');

	const style = $derived.by(() => {
		const wide = place(layout.wide);
		const tall = place(layout.tall);
		return ['x', 'y', 'z', 'w', 'h', 'turn']
			.map((k) => `--${k}: calc(${wide[k] ?? 0} * var(--wide) + ${tall[k] ?? 0} * var(--tall))`)
			.join('; ');
	});
</script>

<div class="at" {style}>{@render children()}</div>

<style>
	.at {
		position: absolute;
		left: 50%;
		top: calc(var(--framed) / 2);
		width: calc(var(--w) * var(--u));
		height: calc(var(--h) * var(--u));
		transform: translate(-50%, -50%) rotateX(var(--tilt))
			translate3d(
				calc(var(--x) * var(--u)),
				calc((var(--look) - var(--y)) * var(--u)),
				calc(var(--z) * var(--u))
			)
			rotateY(calc(var(--turn) * 1rad));
	}
</style>
