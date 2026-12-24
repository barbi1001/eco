<script lang="ts">
	/** A bead, a charm or a pendant: the shop's photo, a rendered picture or the drawing. */
	import type { JewelryComponent } from '$lib/types/jewelry';
	import { resolveMediaUrl } from '$lib/utils/jewelryHelpers';
	import { prepareSvgForRendering } from '$lib/utils/svgSanitizer';
	import { pictures, pieceKey } from './pictures.svelte';

	let { piece }: { piece: JewelryComponent } = $props();
	const picture = $derived(
		piece.image ? resolveMediaUrl(piece.image, 200) : pictures.get(pieceKey(piece))
	);
</script>

{#if picture}
	<img src={picture} alt="" class:photo={piece.image} />
{:else}
	<svg viewBox="-1 -1 22 25" aria-hidden="true">
		{@html prepareSvgForRendering(piece.svgElement)}
	</svg>
{/if}

<style>
	img,
	svg {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	.photo {
		border-radius: 50%;
		object-fit: cover;
	}
</style>
