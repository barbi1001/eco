<script>
	/** The magnifying glass on a photo; it opens `PhotoZoom`. */

	/** @type {{ onclick: () => void }} */
	let { onclick } = $props();
</script>

<button type="button" {onclick} aria-label="לראות את התמונה מקרוב" title="לראות מקרוב">
	<svg viewBox="0 0 24 24" aria-hidden="true">
		<circle cx="10.5" cy="10.5" r="6.5" />
		<path d="M15.5 15.5L21 21M10.5 7.8v5.4M7.8 10.5h5.4" />
	</svg>
</button>

<style>
	button {
		display: flex;
		align-items: center;
		justify-content: center;
		width: var(--side, 48px);
		height: var(--side, 48px);
		border: 2px solid #d9ae4e;
		border-radius: 999px;
		background: #fff8fb;
		box-shadow: 0 6px 14px rgba(58, 10, 31, 0.45);
		color: #c2185b;
		cursor: pointer;
		transition: transform 0.2s ease;
	}
	button:hover {
		transform: scale(1.08);
	}
	button:focus-visible {
		outline: 3px solid #5c0a30;
		outline-offset: 3px;
	}
	svg {
		width: 56%;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.2;
		stroke-linecap: round;
	}
	@media (prefers-reduced-motion: reduce) {
		button {
			transition: none;
		}
	}
</style>
