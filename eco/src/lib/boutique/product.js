/**
 * The shop window of one piece: its photos are on the sides of a cube that turns to
 * the next photo, the price is on a heart balloon, and a big button orders it.
 */
import * as THREE from 'three';
import {
	K,
	V,
	mixc,
	mesh,
	paint,
	rbox,
	tube,
	gradBox,
	pearls,
	bigBow,
	smallBow,
	text3d,
	crown,
	heart,
	awning,
	pearlTrain,
	bricks,
	tuft,
	plinth,
	lantern,
	picture,
	photoAlbum,
	playVideo,
	stopVideo,
	bake
} from './kit.js';
import { createStage, spring, breathe, START_TIME } from './stage.js';
import { PRODUCT } from './layouts.js';

const QUARTER = Math.PI / 2;

/** A cube with a gold-framed picture on four sides and on top. */
function photoCube(M, size) {
	const cube = new THREE.Group();
	const fixed = new THREE.Group();
	fixed.add(gradBox(M, size, size, size, 0.14, (y) => mixc(K.rasp, K.hot, y)));

	const half = size * 0.44;
	const r = 0.12;
	const square = new THREE.Shape();
	square.moveTo(-half + r, -half);
	square.lineTo(half - r, -half);
	square.quadraticCurveTo(half, -half, half, -half + r);
	square.lineTo(half, half - r);
	square.quadraticCurveTo(half, half, half - r, half);
	square.lineTo(-half + r, half);
	square.quadraticCurveTo(-half, half, -half, half - r);
	square.lineTo(-half, -half + r);
	square.quadraticCurveTo(-half, -half, -half + r, -half);
	const edge = square
		.getPoints(5)
		.slice(0, -1)
		.map((p) => V(p.x, p.y, size / 2 + 0.03));

	const faces = [0, 1, 2, 3, 'top'].map((side) => {
		const turn = side === 'top' ? [-QUARTER, 0] : [0, side * QUARTER];
		const frame = tube(edge, 0.05, M.gold, true, 88);
		frame.rotation.set(...turn, 0);
		fixed.add(frame);
		const face = new THREE.Group();
		const pane = picture(square, half * 2, half * 2);
		pane.position.z = size / 2 + 0.012;
		pane.name = `side ${side}`;
		face.rotation.set(...turn, 0);
		face.add(pane);
		cube.add(face);
		return pane;
	});

	const corners = [];
	for (const x of [-1, 1])
		for (const y of [-1, 1])
			for (const z of [-1, 1])
				corners.push(V(x * size * 0.485, y * size * 0.485, z * size * 0.485));
	fixed.add(pearls(M, corners, 0.15));
	cube.add(bake(fixed));
	return { cube, sides: faces.slice(0, 4), top: faces[4] };
}

/** The round order button. `userData.cap` is the part that goes down. */
function orderButton(M) {
	const lathe = (points, colours, material = M.satin) => {
		const curve = new THREE.CatmullRomCurve3(points.map(([x, y]) => V(x, y)));
		const profile = curve.getPoints(24).map((p) => new THREE.Vector2(Math.max(0, p.x), p.y));
		const geometry = new THREE.LatheGeometry(profile, 64);
		paint(geometry, colours);
		return mesh(geometry, material);
	};
	const base = new THREE.Group();
	base.add(
		lathe(
			[
				[0, 0],
				[2.1, 0],
				[2.28, 0.1],
				[2.28, 0.32],
				[2.1, 0.42],
				[1.95, 0.46]
			],
			(x, y) => mixc(K.rasp, K.blush, y)
		),
		lathe(
			[
				[1.98, 0.4],
				[1.98, 0.68],
				[1.86, 0.8],
				[1.7, 0.84],
				[1.5, 0.84]
			],
			(x, y) => mixc(K.hot, K.champ, y)
		)
	);
	for (const [r, y, thickness] of [
		[2.27, 0.08, 0.05],
		[2.12, 0.42, 0.055],
		[1.92, 0.76, 0.06],
		[1.62, 0.86, 0.09]
	]) {
		const ring = mesh(new THREE.TorusGeometry(r, thickness, 8, 72), M.gold);
		ring.rotation.x = QUARTER;
		ring.position.y = y;
		base.add(ring);
	}
	const beads = [];
	for (let i = 0; i < 44; i++) {
		const a = (i / 44) * Math.PI * 2;
		beads.push(V(Math.cos(a) * 2.0, 0.6, Math.sin(a) * 2.0));
	}
	base.add(pearls(M, beads, 0.085));

	const cap = new THREE.Group();
	const dome = lathe(
		[
			[1.5, 0.5],
			[1.52, 1.05],
			[1.42, 1.3],
			[1.2, 1.4],
			[0.7, 1.46],
			[0.02, 1.48]
		],
		(x, y) => mixc(K.wine, K.hot, 0.25 + y * 0.75),
		M.candyMix
	);
	const label = text3d(M, 'להזמנה', { size: 0.56, depth: 0.1, maxW: 2.2 });
	label.rotation.x = -QUARTER;
	label.position.set(0, 1.44, -0.35);
	const badge = heart(0.42, M.pearl);
	badge.rotation.x = -QUARTER;
	badge.position.set(0, 1.45, 0.6);
	cap.add(dome, label, badge);

	const button = new THREE.Group();
	button.add(bake(base), bake(cap));
	button.userData.cap = cap;
	return button;
}

/** The window, its canopy and the wall around it. */
async function shopWindow(M, D) {
	const G = new THREE.Group();
	const { w, h } = D.window;
	G.add(bricks(M, D.wall));
	const quilt = tuft(M, { w, h, s: 1.35, A: 0.22 });
	quilt.position.set(D.x, h / 2 + 0.3, 0.12);
	G.add(quilt);
	await breathe();
	for (const side of [1, -1]) {
		const x = D.x + side * (w / 2 + 0.2);
		const post = gradBox(M, 0.62, h + 0.5, 1.5, 0.14);
		post.position.set(x, h / 2 + 0.3, 0.7);
		G.add(post);
		for (const q of [-1, 1]) {
			const trim = mesh(rbox(0.08, h + 0.5, 0.1, 0.04), M.gold);
			trim.position.set(x + q * 0.25, h / 2 + 0.3, 1.46);
			G.add(trim);
		}
	}
	const sill = gradBox(M, w + 1.7, 0.6, 2.9, 0.14, (y) => mixc(K.wine, K.hot, y));
	sill.position.set(D.x, 0.12, 1.2);
	G.add(sill);
	for (const y of [0.4, -0.14]) {
		const trim = mesh(rbox(w + 1.76, 0.09, 0.1, 0.04), M.gold);
		trim.position.set(D.x, y, 2.63);
		G.add(trim);
	}
	const canopy = awning(M, D.awning);
	canopy.position.x = D.x;
	const stand = plinth(M, { ...D.stand, tiers: 2 });
	stand.position.set(D.x, 0.42, D.cube.z);
	G.add(canopy, stand);
	await breathe();
	return bake(G);
}

/** A heart on a string, with the price on it. */
function priceBalloon(M, D, price) {
	const { size } = D.heart;
	const balloon = new THREE.Group();
	const string = [];
	for (let i = 0; i <= 14; i++) {
		string.push(V(Math.sin(i * 0.75) * 0.09, -size * 1.05 - i * 0.13, 0));
	}
	const knot = smallBow(M, { s: 0.42 });
	knot.position.set(0, -size * 1.02, 0.1);
	balloon.add(heart(size, M.candy, { n: 72, m: 14 }), knot, tube(string, 0.028, M.gold, false, 40));
	bake(balloon);
	if (price) {
		const label = text3d(M, price, { size: 0.62, depth: 0.08, maxW: 1.5 });
		label.position.set(0, 0.08, size * 0.5);
		balloon.add(label);
	}
	return balloon;
}

/**
 * Resolves once the first image is drawn, or to null when WebGL is unavailable.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {import('./stage.js').StageOptions & {
 *   tall?: boolean,
 *   photos?: { src: string, video?: string }[],
 *   index?: number,
 *   price?: string,
 *   onPhoto?: (index: number) => void,
 *   onHit?: (name: 'buy' | 'cube', index: number) => void
 * }} options  `onPhoto` reports that the visitor turned the cube by hand; `onHit` gets the
 *   photo that was pressed, which can also be the one on the side
 */
export async function mountProduct(
	canvas,
	{ tall = false, photos = [], index = 0, price = '', onPhoto, onHit, ...options } = {}
) {
	const D = tall ? PRODUCT.tall : PRODUCT.wide;
	const springs = { turn: spring(D.cube.turn, 34, 9), press: spring(0, 220, 14) };
	const album = photoAlbum();
	const count = photos.length;
	const at = (i) => ((i % count) + count) % count;
	let sides = [];
	let balloon;
	let quarters = 0; // quarter turns made so far; side `quarters % 4` faces the visitor
	let playing = null;
	let disposed = false;

	const side = (offset) => sides[(((quarters + offset) % 4) + 4) % 4];
	/** Puts a photo on the side that is `offset` quarter turns away from the visitor. */
	async function hang(offset) {
		if (!count) return;
		const pane = side(offset);
		const photo = photos[at(index + offset)];
		pane.userData.photo = photo;
		const texture = await album.get(photo.src);
		if (pane.userData.photo === photo && !disposed) pane.userData.show(texture);
	}
	function endVideo() {
		if (playing) stopVideo(playing);
		playing = null;
	}
	async function startVideo() {
		const photo = photos[index];
		if (!photo?.video) return;
		const pane = side(0);
		const texture = await playVideo(photo.video);
		if (!texture) return;
		if (disposed || photos[index] !== photo || playing) {
			stopVideo(texture);
			return;
		}
		playing = texture;
		pane.userData.show(texture);
	}

	const stage = await createStage(
		canvas,
		async (root, M) => {
			root.add(await shopWindow(M, D));
			await breathe();

			const bow = bake(bigBow(M, D.bow));
			bow.position.set(D.x, D.bow.y, 2.0);
			const topCrown = bake(crown(M, { R: 0.62, h: 0.98 }));
			topCrown.position.set(D.x, D.bow.y + 0.62, 2.2);
			const train = bake(pearlTrain(M, { ...D.train, bow: D.bow, z: 2.0, awning: D.awning }));
			train.position.set(D.x, D.bow.y, 0);
			root.add(bow, topCrown, train);
			await breathe();

			const lights = (D.lanterns ? [1, -1] : []).map((s) => {
				const light = bake(lantern(M, { s: 0.62, len: 2.2 }));
				light.position.set(D.x + s * (D.window.w / 2 - 0.65), 5.55, 1.7);
				root.add(light);
				return light;
			});

			const built = photoCube(M, D.cube.size);
			const { cube } = built;
			sides = built.sides;
			cube.name = 'cube';
			cube.position.set(D.x, D.cube.y, D.cube.z);
			root.add(cube);
			await breathe();

			balloon = priceBalloon(M, D, price);
			balloon.position.set(D.x + D.heart.x, D.heart.y, D.heart.z);
			root.add(balloon);

			const button = orderButton(M);
			button.scale.setScalar(D.buy.size);
			button.position.set(D.x + D.buy.x, D.buy.y, D.buy.z);
			button.rotation.x = 0.62;
			button.name = 'buy';
			root.add(button);
			await breathe();

			// The two sides in view must be there when the scene appears; the rest can follow.
			await Promise.all([hang(0), hang(1)]);
			hang(-1);
			hang(2);
			if (count) album.get(photos[Math.min(4, count - 1)].src).then(built.top.userData.show);

			return {
				view: D.view,
				springs,
				busy: () => Boolean(playing),
				tick(time) {
					cube.rotation.y = springs.turn.x;
					// At rest when the scene starts, where the page draws photos and price on the still.
					const t = time - START_TIME;
					cube.position.y = D.cube.y + Math.sin(t * 0.9) * 0.05;
					balloon.position.y = D.heart.y + Math.sin(t * 1.2) * 0.12;
					balloon.rotation.y = Math.sin(t * 0.8) * 0.22;
					balloon.rotation.z = Math.sin(t * 0.9) * 0.04;
					bow.rotation.z = Math.sin(time * 0.7) * 0.008;
					train.rotation.z = Math.sin(time * 1.1) * 0.012;
					topCrown.rotation.y = time * 0.25;
					button.userData.cap.position.y = -springs.press.x * 0.34;
					lights.forEach((light, i) => {
						light.rotation.z = Math.sin(time * 1.05 + i * 1.3) * 0.03;
					});
				}
			};
		},
		{
			...options,
			cursor: (name) => (name === 'buy' ? 'pointer' : 'zoom-in'),
			onHit(name) {
				const pressed = sides.find((pane) => pane.name === name)?.userData.photo;
				onHit?.(name === 'buy' ? 'buy' : 'cube', pressed ? photos.indexOf(pressed) : index);
			},
			onDrag(dx, done) {
				if (count < 2) return;
				if (!done) {
					springs.turn.t = -quarters * QUARTER + dx * 0.011;
				} else {
					const step = Math.abs(dx) > 40 ? -Math.sign(dx) : 0;
					turnTo(at(index + step), step);
					if (step) onPhoto?.(index);
				}
				stage.kick();
			}
		}
	);
	if (!stage) {
		album.dispose();
		return null;
	}

	let settle;
	function turnTo(next, step) {
		endVideo();
		index = next;
		quarters += step;
		springs.turn.t = -quarters * QUARTER;
		if (step) {
			hang(0).then(stage.redraw);
			hang(step).then(stage.redraw);
			hang(2).then(stage.redraw);
			clearTimeout(settle);
			// The side that just left is still in view while the cube turns.
			settle = setTimeout(() => hang(-step).then(stage.redraw), 700);
		}
		startVideo().then(stage.kick);
		stage.kick();
	}
	if (!matchMedia('(prefers-reduced-motion: reduce)').matches) startVideo().then(stage.kick);

	return {
		internals: { ...stage.internals, balloon },
		/** Turns the cube a quarter, so that photo `next` faces the visitor. */
		show(next) {
			turnTo(next, next === index ? 0 : next > index ? 1 : -1);
		},
		press() {
			springs.press.t = 1;
			stage.kick();
			setTimeout(() => {
				springs.press.t = 0;
				stage.kick();
			}, 150);
		},
		dispose() {
			disposed = true;
			clearTimeout(settle);
			endVideo();
			album.dispose();
			stage.dispose();
		}
	};
}
