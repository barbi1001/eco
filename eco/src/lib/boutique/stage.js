/**
 * Runs one 3D scene on a canvas: renderer, light, camera framing, pointer
 * parallax and a render loop that stops when nothing is moving.
 */
import * as THREE from 'three';
import { makeEnv, makeMats, disposeAll } from './kit.js';
import { FOV, cameraDistance } from './layouts.js';

/** The moment every scene starts from; the still images show it too. */
export const START_TIME = 2.2;
/** How long the gentle movement goes on after the last touch, before the scene settles. */
const AWAKE_MS = 5000;

/** Lets the page handle input between two chunks of work. */
export const breathe = () =>
	globalThis.scheduler?.yield?.() ?? new Promise((resolve) => setTimeout(resolve));

/** Damped spring; `t` is the target, `x` the current value. */
export function spring(value, stiffness = 60, damping = 11) {
	return {
		x: value,
		t: value,
		v: 0,
		/** Advances the spring and reports whether it is still moving. */
		step(dt) {
			const n = Math.ceil(dt / 0.008);
			const h = dt / n;
			for (let i = 0; i < n; i++) {
				this.v += (-(this.x - this.t) * stiffness - this.v * damping) * h;
				this.x += this.v * h;
			}
			return Math.abs(this.x - this.t) + Math.abs(this.v) > 0.0006;
		},
		snap() {
			this.x = this.t;
			this.v = 0;
		}
	};
}

/**
 * @typedef {object} SceneParts
 * @property {import('./layouts.js').View} view
 * @property {Record<string, ReturnType<typeof spring>>} springs
 * @property {(time: number) => void} tick  poses the scene for a moment in time
 * @property {() => boolean} [busy]  keeps drawing while true, for a playing video
 *
 * @typedef {object} StageOptions
 * @property {HTMLElement} [host]  element whose pointer movement drives the scene
 * @property {HTMLElement} [dock]  page controls along the bottom; the view is framed above them
 * @property {(name: string) => void} [onHit]  a named object was clicked
 * @property {(name: string) => string} [cursor]  the CSS cursor over a named object
 * @property {(dx: number, done: boolean) => void} [onDrag]  sideways movement since the press
 * @property {() => void} [onLost]  the browser took the WebGL context away
 * @property {boolean} [transparent]  no background, for cutting parts out in `poster.js`
 */

/**
 * @param {HTMLCanvasElement} canvas
 * @param {(root: THREE.Group, materials: ReturnType<typeof makeMats>) => Promise<SceneParts>} build
 * @param {StageOptions} options
 * @returns the running stage with its first image drawn, or null when WebGL is unavailable
 */
export async function createStage(
	canvas,
	build,
	{ host = canvas, dock, onHit, cursor = () => 'pointer', onDrag, onLost, transparent = false } = {}
) {
	let renderer;
	try {
		renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: transparent });
	} catch {
		return null;
	}
	renderer.toneMapping = THREE.NeutralToneMapping;
	renderer.toneMappingExposure = 1.02;
	renderer.shadowMap.enabled = true;
	renderer.shadowMap.type = THREE.PCFSoftShadowMap;
	renderer.shadowMap.autoUpdate = false;

	const scene = new THREE.Scene();
	if (!transparent) scene.background = new THREE.Color('#ff83a8');
	const environment = makeEnv(renderer);
	scene.environment = environment;
	scene.environmentIntensity = 0.8;
	const root = new THREE.Group();
	scene.add(root);
	await breathe();
	const { view, springs, tick, busy } = await build(root, makeMats());
	await breathe();
	/** The clickable parts. The rest is scenery, and testing it would only cost time. */
	const targets = root.children.filter((part) => part.name);

	const key = new THREE.DirectionalLight('#fff3df', 2.5);
	key.position.set(...view.key);
	key.target.position.set(0, view.lookY, 0);
	key.castShadow = true;
	key.shadow.mapSize.set(2048, 2048);
	key.shadow.bias = -0.0006;
	key.shadow.normalBias = 0.035;
	key.shadow.radius = 5;
	Object.assign(key.shadow.camera, {
		left: -view.shadow,
		right: view.shadow,
		top: view.shadow,
		bottom: -view.shadow,
		near: 1,
		far: 50
	});
	scene.add(key, key.target, new THREE.HemisphereLight('#fff0e6', '#c03a72', 0.55));

	const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 120);
	const panX = spring(0, 40, 12);
	const panY = spring(0, 40, 12);
	const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
	let distance = 30;
	let pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
	let started = false; // nothing is drawn until the shaders are compiled, see `warmUp`
	let disposed = false;
	let visible = true;
	let dirty = true;

	function placeCamera(x = panX.x, y = panY.x) {
		camera.position.set(Math.sin(x) * distance, view.y + y * 5, Math.cos(x) * distance);
		camera.lookAt(0, view.lookY, 0);
		camera.updateMatrixWorld();
	}

	function resize() {
		const width = canvas.clientWidth || 1;
		const height = canvas.clientHeight || 1;
		renderer.setPixelRatio(pixelRatio);
		renderer.setSize(width, height, false);

		// On short screens the controls cover more than the scene reserves for them, so the
		// framed area ends above them and the camera simply shows more floor underneath.
		const covered = dock
			? canvas.getBoundingClientRect().bottom - dock.getBoundingClientRect().top
			: 0;
		const framed = Math.max(1, Math.min(height, (height - covered) / (1 - view.reserve)));
		camera.aspect = width / framed;
		camera.setViewOffset(width, framed, 0, 0, width, height);
		const [spanX, spanY] = view.span;
		distance = cameraDistance(Math.max(spanY, spanX / camera.aspect));
		camera.updateProjectionMatrix();
		redraw();
	}

	/* ---------- render loop ---------- */
	let request = 0;
	let last = 0;
	let time = START_TIME;
	let awakeUntil = 0;
	let sway = 0; // 0..1, eases the idle movement in and out
	let slow = 0;

	function render() {
		tick(time);
		placeCamera();
		renderer.render(scene, camera);
	}

	/**
	 * Weak phones: after a run of slow frames, trade sharpness for smooth movement.
	 * Gaps longer than that are the browser throttling a background page, not our work.
	 */
	function watchSpeed(ms) {
		if (ms > 250) return;
		slow = ms > 45 ? slow + 1 : Math.max(0, slow - 1);
		if (slow < 12 || pixelRatio <= 1) return;
		slow = 0;
		pixelRatio = Math.max(1, pixelRatio * 0.75);
		resize();
	}

	function frame(now) {
		request = 0;
		if (disposed || !visible) return;
		const elapsed = now - last;
		const dt = Math.min(0.05, elapsed / 1000 || 0.016);
		last = now;

		let moving = false;
		for (const name in springs) {
			if (calm.matches) {
				moving ||= springs[name].x !== springs[name].t;
				springs[name].snap();
			} else moving = springs[name].step(dt) || moving;
		}
		let panning = panX.step(dt);
		panning = panY.step(dt) || panning;

		const awake = !calm.matches && now < awakeUntil;
		sway += ((awake ? 1 : 0) - sway) * Math.min(1, dt * 2.2);
		if (!awake && (sway < 0.02 || calm.matches)) sway = 0;
		time += dt * sway;

		const playing = busy?.() ?? false;
		if (moving || panning || dirty || playing || sway > 0) {
			// The light is fixed, so shadows only change when something other than the camera moves.
			if (moving || dirty) renderer.shadowMap.needsUpdate = true;
			dirty = false;
			render();
		}
		if (moving || panning || awake || playing || sway > 0) {
			watchSpeed(elapsed);
			request = requestAnimationFrame(frame);
		}
	}

	function kick() {
		if (request || disposed || !started) return;
		request = requestAnimationFrame((now) => {
			last = now - 16;
			frame(now);
		});
	}
	function redraw() {
		dirty = true;
		kick();
	}

	/* ---------- pointer ---------- */
	const raycaster = new THREE.Raycaster();
	const pointer = new THREE.Vector2();
	let press = null;
	let lastHover = 0;

	function nameAt(event) {
		const box = canvas.getBoundingClientRect();
		pointer.set(
			((event.clientX - box.left) / box.width) * 2 - 1,
			1 - ((event.clientY - box.top) / box.height) * 2
		);
		raycaster.setFromCamera(pointer, camera);
		// `visible` hides an object from the camera but not from the raycaster.
		const hit = raycaster.intersectObjects(targets, true).find(({ object }) => {
			for (let node = object; node; node = node.parent) if (!node.visible) return false;
			return true;
		});
		for (let node = hit?.object; node; node = node.parent) if (node.name) return node.name;
		return '';
	}

	const hostEvents = {
		pointermove(event) {
			awakeUntil = performance.now() + AWAKE_MS;
			if (!calm.matches && event.pointerType !== 'touch') {
				const box = canvas.getBoundingClientRect();
				panX.t = ((event.clientX - box.left) / box.width - 0.5) * 0.12;
				panY.t = ((event.clientY - box.top) / box.height - 0.5) * -0.09;
			}
			kick();
		},
		pointerdown() {
			awakeUntil = performance.now() + AWAKE_MS;
			kick();
		},
		focusin() {
			awakeUntil = performance.now() + AWAKE_MS;
			kick();
		},
		pointerleave() {
			panX.t = panY.t = 0;
			kick();
		}
	};
	const canvasEvents = {
		pointermove(event) {
			if (press) {
				const dx = event.clientX - press.x;
				if (Math.abs(dx) > 8) press.dragged = true;
				if (press.dragged) onDrag?.(dx, false);
				return;
			}
			if (event.pointerType === 'touch' || event.timeStamp - lastHover < 90) return;
			lastHover = event.timeStamp;
			const name = nameAt(event);
			canvas.style.cursor = name && cursor(name);
		},
		pointerdown(event) {
			press = { x: event.clientX, y: event.clientY, dragged: false };
			canvas.setPointerCapture?.(event.pointerId);
		},
		pointerup(event) {
			const start = press;
			press = null;
			if (start?.dragged) return onDrag?.(event.clientX - start.x, true);
			if (!start || Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8) return;
			const name = nameAt(event);
			if (name) onHit?.(name);
		},
		pointercancel() {
			if (press?.dragged) onDrag?.(0, true);
			press = null;
		},
		webglcontextlost() {
			onLost?.();
		}
	};
	const listen = (target, events, method) => {
		for (const type in events) target[method](type, events[type], { passive: true });
	};
	listen(host, hostEvents, 'addEventListener');
	listen(canvas, canvasEvents, 'addEventListener');
	calm.addEventListener('change', redraw);

	const sizes = new ResizeObserver(resize);
	sizes.observe(canvas);
	if (dock) sizes.observe(dock);
	const sight = new IntersectionObserver((entries) => {
		visible = entries[entries.length - 1].isIntersecting;
		if (visible) redraw();
	});
	sight.observe(canvas);

	/**
	 * Compiles the shaders (off the main thread where the browser allows it) and sends
	 * every part to the GPU, including those still behind the doors. Otherwise the first
	 * opening would stop halfway to do it.
	 */
	async function warmUp() {
		resize();
		tick(time);
		const hidden = [];
		root.traverse((part) => {
			if (part.visible) return;
			part.visible = true;
			hidden.push(part);
		});
		await renderer.compileAsync(scene, camera);
		renderer.shadowMap.needsUpdate = true;
		renderer.render(scene, camera);
		for (const part of hidden) part.visible = false;
		await breathe();
		started = true;
		renderer.shadowMap.needsUpdate = true;
		render();
		redraw();
	}
	await warmUp();

	return {
		springs,
		kick,
		redraw,
		/** Used by `poster.js` to render the still images. */
		internals: { renderer, camera, view, render, setDistance: (value) => (distance = value) },
		dispose() {
			disposed = true;
			cancelAnimationFrame(request);
			sizes.disconnect();
			sight.disconnect();
			calm.removeEventListener('change', redraw);
			listen(host, hostEvents, 'removeEventListener');
			listen(canvas, canvasEvents, 'removeEventListener');
			disposeAll(scene);
			environment.dispose();
			renderer.dispose();
			renderer.forceContextLoss();
		}
	};
}
