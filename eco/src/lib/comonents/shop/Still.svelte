<script>
	/** A still image of the scene, exactly where the live scene will appear. */
	import { getContext } from 'svelte';

	/** @type {{ wide: string, tall: string, alt?: string, priority?: boolean }} */
	let { wide, tall, alt = '', priority = false } = $props();
	const { layout, query } = getContext('boutique');
</script>

<picture>
	<source
		media={query}
		srcset={tall}
		width={layout.tall.still.width}
		height={layout.tall.still.height}
	/>
	<img
		src={wide}
		width={layout.wide.still.width}
		height={layout.wide.still.height}
		{alt}
		fetchpriority={priority ? 'high' : 'auto'}
	/>
</picture>

<style>
	img {
		position: absolute;
		left: 50%;
		top: calc(var(--framed) / 2);
		width: auto;
		max-width: none;
		height: var(--still);
		transform: translate(-50%, -50%);
		pointer-events: none;
	}
</style>
