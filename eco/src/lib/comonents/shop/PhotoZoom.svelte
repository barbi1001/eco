<script>
	/**
	 * The photos of a piece over the whole screen, to look at them up close: press a photo,
	 * pinch it, turn the wheel or use the buttons. It opens when it is mounted.
	 */
	import { onMount, untrack } from 'svelte';

	/**
	 * @type {{
	 *   photos: ReturnType<typeof import('./shop.js').photoOf>[],
	 *   name: string,
	 *   index?: number,
	 *   onclose: (index: number) => void
	 * }}  `onclose` gets the photo that was looked at last
	 */
	let { photos, name, index = 0, onclose } = $props();

	const MAX = 5;
	const PRESS_ZOOM = 2.5;
	const BUTTON_ZOOM = 1.6;
	const DOUBLE_PRESS_MS = 350;

	let dialog = $state();
	let stage = $state();
	let current = $state(untrack(() => index));
	/** The scale of the photo and how far, in pixels, it is moved from the middle. */
	let view = $state.raw({ scale: 1, x: 0, y: 0 });
	let swipe = $state(0);
	let glide = $state(false);
	let sharp = $state(false);
	const photo = $derived(photos[current]);

	const fingers = new Map();
	let gesture = null;
	let lastPress = performance.now(); // the press that opened this

	onMount(() => {
		dialog.showModal();
		dialog.focus(); // and not its first button, which would light up
	});

	/** The size of the photo when it just fits the stage. */
	function fitted() {
		const media = stage.querySelector('img, video');
		const w = media?.videoWidth || media?.naturalWidth || stage.clientWidth;
		const h = media?.videoHeight || media?.naturalHeight || stage.clientHeight;
		const fit = Math.min(stage.clientWidth / w, stage.clientHeight / h);
		return [w * fit, h * fit];
	}
	/** Moves the photo, but never so far that its edge comes inside the stage. */
	function place(scale, x, y) {
		const [w, h] = fitted();
		const within = (value, size, frame) => {
			const room = Math.max(0, (size * scale - frame) / 2);
			return Math.min(room, Math.max(-room, value));
		};
		view = {
			scale,
			x: within(x, w, stage.clientWidth),
			y: within(y, h, stage.clientHeight)
		};
	}
	/** Zooms so that what is seen at `from` ends up at `to`; both are measured from the middle. */
	function zoom(scale, from = { x: 0, y: 0 }, to = from) {
		scale = Math.min(MAX, Math.max(1, scale));
		const grown = scale / view.scale;
		place(scale, to.x - (from.x - view.x) * grown, to.y - (from.y - view.y) * grown);
	}
	function press(factor) {
		glide = true;
		zoom(view.scale * factor);
	}
	function go(step) {
		if (photos.length < 2) return;
		glide = sharp = false;
		view = { scale: 1, x: 0, y: 0 };
		current = (current + step + photos.length) % photos.length;
	}

	/* ---------- mouse and fingers ---------- */
	function pointOf(event) {
		const box = stage.getBoundingClientRect();
		return {
			x: event.clientX - box.left - box.width / 2,
			y: event.clientY - box.top - box.height / 2
		};
	}
	/** The middle of the first two fingers and the distance between them. */
	function grip() {
		const [a, b = a] = fingers.values();
		return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, spread: Math.hypot(a.x - b.x, a.y - b.y) };
	}
	function down(event) {
		if (event.button) return;
		stage.setPointerCapture(event.pointerId);
		const point = pointOf(event);
		if (!fingers.size) gesture = { from: point, moved: false, pinched: false };
		fingers.set(event.pointerId, point);
		if (fingers.size > 1) gesture.moved = gesture.pinched = true;
		glide = false;
		swipe = 0;
	}
	function move(event) {
		if (!fingers.has(event.pointerId)) return;
		const point = pointOf(event);
		const { from } = gesture;
		if (!gesture.moved && Math.hypot(point.x - from.x, point.y - from.y) < 8) return;
		gesture.moved = true;
		const before = grip();
		fingers.set(event.pointerId, point);
		const now = grip();
		if (fingers.size > 1) zoom((view.scale * now.spread) / (before.spread || 1), before, now);
		else if (view.scale > 1) zoom(view.scale, before, now);
		else if (photos.length > 1 && !gesture.pinched) swipe = point.x - from.x;
	}
	function up(event) {
		if (!fingers.delete(event.pointerId) || fingers.size) return;
		glide = true;
		// The page reads from right to left, so the next photo waits on the left.
		const turn = Math.abs(swipe) > 60 ? Math.sign(swipe) : 0;
		swipe = 0;
		if (turn) go(turn);
		else if (!gesture.moved) pressed(gesture.from, event.timeStamp);
	}
	function pressed(point, time) {
		const again = time - lastPress < DOUBLE_PRESS_MS;
		lastPress = time;
		if (again) return; // a double press does the same as a single one
		if (view.scale > 1) return zoom(1);
		const [w, h] = fitted();
		if (Math.abs(point.x) > w / 2 || Math.abs(point.y) > h / 2) return dialog.close();
		zoom(PRESS_ZOOM, point);
	}
	function cancel(event) {
		fingers.delete(event.pointerId);
		if (gesture) gesture.moved = true;
		swipe = 0;
	}
	function wheel(event) {
		event.preventDefault();
		glide = false;
		const turned = event.deltaY * (event.deltaMode ? 16 : 1);
		// A pinch on a touchpad arrives as a wheel with `ctrlKey`, in much smaller steps.
		zoom(view.scale * Math.exp(-turned * (event.ctrlKey ? 0.01 : 0.002)), pointOf(event));
	}

	/* ---------- keyboard; Escape is handled by the dialog itself ---------- */
	const ARROWS = {
		ArrowLeft: [1, 0],
		ArrowRight: [-1, 0],
		ArrowUp: [0, 1],
		ArrowDown: [0, -1]
	};
	function key(event) {
		if (event.ctrlKey || event.metaKey || event.altKey) return;
		const arrow = ARROWS[event.key];
		if (arrow && view.scale > 1) {
			glide = true;
			place(view.scale, view.x + arrow[0] * 90, view.y + arrow[1] * 90);
		} else if (arrow) go(arrow[0]);
		else if (event.key === '+' || event.key === '=') press(BUTTON_ZOOM);
		else if (event.key === '-') press(1 / BUTTON_ZOOM);
		else return;
		event.preventDefault();
		event.stopPropagation(); // the gallery under this one listens to the arrows as well
	}
</script>

<svelte:window onresize={() => place(view.scale, view.x, view.y)} />

<dialog
	bind:this={dialog}
	class="zoom"
	tabindex="-1"
	aria-label="{name}, תמונות מקרוב"
	onclose={() => onclose(current)}
	onkeydown={key}
	onwheel={wheel}
>
	<div
		bind:this={stage}
		class="stage"
		class:near={view.scale > 1}
		role="presentation"
		onpointerdown={down}
		onpointermove={move}
		onpointerup={up}
		onpointercancel={cancel}
	>
		{#key current}
			<div class="appear">
				<div
					class="photo"
					class:glide
					style:transform="translate({view.x + swipe}px, {view.y}px) scale({view.scale})"
				>
					{#if photo.video}
						<video src={photo.video} poster={photo.src} autoplay muted loop playsinline></video>
					{:else}
						<img src={photo.src} alt={name} draggable="false" />
						<!-- The sharp version is big, so it covers the ready one when it arrives -->
						<img
							class="sharp"
							class:ready={sharp}
							src={photo.full}
							alt=""
							draggable="false"
							onload={() => (sharp = true)}
						/>
					{/if}
				</div>
			</div>
		{/key}
	</div>

	<div class="bar">
		{#if photos.length > 1}
			<button onclick={() => go(-1)} aria-label="התמונה הקודמת">
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
			</button>
		{/if}
		<button
			onclick={() => press(1 / BUTTON_ZOOM)}
			aria-label="להתרחק"
			aria-disabled={view.scale <= 1}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" /></svg>
		</button>
		{#if photos.length > 1}
			<span role="status" aria-label="תמונה {current + 1} מתוך {photos.length}">
				{current + 1} / {photos.length}
			</span>
		{/if}
		<button
			onclick={() => press(BUTTON_ZOOM)}
			aria-label="להתקרב"
			aria-disabled={view.scale >= MAX}
		>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M12 5v14" /></svg>
		</button>
		{#if photos.length > 1}
			<button onclick={() => go(1)} aria-label="התמונה הבאה">
				<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
			</button>
		{/if}
	</div>
	<button class="close" onclick={() => dialog.close()} aria-label="סגירה">
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
	</button>
</dialog>

<style>
	.zoom {
		position: fixed;
		inset: 0;
		width: 100%;
		max-width: none;
		height: 100%;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		overflow: hidden;
		outline: none;
		background: radial-gradient(circle at 50% 45%, #6e0f3a, #2f0519 85%);
		color: #fff6d5;
		font-family: 'Heebo', Arial, sans-serif;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
	}
	.zoom[open] {
		display: flex;
		flex-direction: column;
		animation: appear 0.2s ease;
	}
	.stage {
		position: relative;
		flex: 1;
		min-height: 0;
		overflow: hidden;
		cursor: zoom-in;
	}
	.stage.near {
		cursor: zoom-out;
	}
	.stage.near:active {
		cursor: grabbing;
	}
	.appear {
		position: absolute;
		inset: 0;
		animation: appear 0.2s ease;
	}
	.photo {
		width: 100%;
		height: 100%;
	}
	.photo.glide {
		transition: transform 0.25s ease;
	}
	.photo > * {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: contain;
	}
	.sharp {
		opacity: 0;
	}
	.sharp.ready {
		opacity: 1;
	}

	.bar {
		flex: none;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 12px;
		padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px));
	}
	.bar span {
		min-width: 58px;
		font-size: 17px;
		text-align: center;
		direction: ltr;
	}
	button {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 50px;
		height: 50px;
		border: 2px solid #d9ae4e;
		border-radius: 999px;
		background: #fff8fb;
		color: #c2185b;
		cursor: pointer;
	}
	button[aria-disabled='true'] {
		opacity: 0.45;
		cursor: default;
	}
	.zoom button:focus-visible {
		outline: 3px solid #fff6d5;
		outline-offset: 3px;
	}
	.close {
		position: absolute;
		top: calc(12px + env(safe-area-inset-top, 0px));
		left: 12px;
	}
	svg {
		width: 26px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.zoom[open],
		.appear {
			animation: none;
		}
		.photo.glide {
			transition: none;
		}
	}
</style>
