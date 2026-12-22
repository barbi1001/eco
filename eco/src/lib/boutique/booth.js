/**
 * Development helper: the parts of the order form that are pictures. The form is a booth
 * of the boutique, so its roof, its quilted wall and the balloon that says thank you are
 * made of the same pieces as the scenes. `poster.js` renders them; nothing on the site
 * imports this file.
 */
import * as THREE from 'three';
import { V, awning, bigBow, crown, heart, smallBow, tube, pearlTrain, tuft, bake } from './kit.js';
import { createStage } from './stage.js';

/** The awning with the bow, its pearls and the crown. The origin is the edge of the cloth. */
function roof(root, M, { cloth, bow, train, top }) {
	const canopy = awning(M, cloth);
	const ribbon = bigBow(M, bow);
	ribbon.position.set(0, bow.y, 2.0);
	const jewel = crown(M, top);
	jewel.position.set(0, bow.y + bow.H / 2 + 0.02, 2.2);
	const pearls = pearlTrain(M, { ...train, bow, z: 2.0, awning: cloth });
	pearls.position.set(0, bow.y, 0);
	root.add(bake(canopy), bake(ribbon), bake(jewel), bake(pearls));
}

function balloon(root, M) {
	const string = [];
	for (let i = 0; i <= 14; i++) string.push(V(Math.sin(i * 0.75) * 0.09, -1.1 - i * 0.1, 0));
	const knot = smallBow(M, { s: 0.42 });
	knot.position.set(0, -1.05, 0.1);
	root.add(heart(1, M.candy, { n: 72, m: 14 }), knot, tube(string, 0.028, M.gold, false, 40));
}

/**
 * `box` is what the picture shows, in scene units: left, right, bottom, top. Its zero is
 * the gold edge of the cloth, which is `front` in front of the origin. The CSS of
 * OrderForm.svelte repeats the measurements of the two roofs.
 */
const PARTS = {
	'order-roof-wide': {
		width: 1960,
		box: [-10.9, 10.9, -1.6, 3],
		front: 2.2,
		build: (root, M) =>
			roof(root, M, {
				cloth: { n: 17, wt: 17.6, wb: 21.2, yt: 1.15, yb: 0, zt: 0.4, zb: 2.2, drop: 1.0 },
				bow: { W: 3.7, H: 1.05, D: 0.6, y: 1.35 },
				train: {
					strands: [
						[0.28, 0.9],
						[0.85, 0.5],
						[1.5, 0.95],
						[2.2, 0.45],
						[3.0, 0.9]
					]
				},
				top: { R: 0.6, h: 0.84 }
			})
	},
	'order-roof-tall': {
		width: 1080,
		box: [-4.95, 4.95, -1.45, 2.5],
		front: 2,
		build: (root, M) =>
			roof(root, M, {
				cloth: { n: 9, wt: 7.6, wb: 9.4, yt: 1.0, yb: 0, zt: 0.4, zb: 2.0, drop: 0.95 },
				bow: { W: 2.3, H: 0.85, D: 0.5, y: 1.08 },
				train: {
					strands: [
						[0.27, 0.85],
						[0.75, 0.45],
						[1.3, 0.85],
						[1.9, 0.4]
					],
					r: 0.065
				},
				top: { R: 0.5, h: 0.7 }
			})
	},
	/** One repeat of the pattern, cut from the middle of a wall so that its edges meet. */
	'order-quilt': {
		width: 220,
		box: [-0.675, 0.675, -0.675, 0.675],
		tilt: 0,
		solid: true,
		build: (root, M) => root.add(tuft(M, { w: 27, h: 27, s: 1.35, A: 0.22 }))
	},
	'order-heart': { width: 420, box: [-1.15, 1.15, -2.65, 1.12], tilt: 0, build: balloon }
};

export async function renderBooth(quality = 0.82) {
	const out = {};
	for (const [name, part] of Object.entries(PARTS)) {
		const { width, box, front = 0, tilt = 0.1, solid = false, build } = part;
		const canvas = document.createElement('canvas');
		let scene;
		const stage = await createStage(
			canvas,
			async (root, M) => {
				build(root, M);
				scene = root.parent;
				return {
					view: { y: 1, lookY: 0.5, span: [24, 12], reserve: 0, shadow: 13, key: [-7, 14, 15] },
					springs: {},
					tick() {}
				};
			},
			{ transparent: !solid }
		);
		// Without perspective the picture is measured exactly, and a pattern repeats exactly.
		const [left, right, bottom, top] = box;
		const camera = new THREE.OrthographicCamera(left, right, top, bottom, 1, 80);
		camera.position.set(0, Math.sin(tilt) * 40, front + Math.cos(tilt) * 40);
		camera.lookAt(0, 0, front);
		const { renderer } = stage.internals;
		renderer.setPixelRatio(1);
		renderer.setSize(width, Math.round((width * (top - bottom)) / (right - left)), false);
		renderer.render(scene, camera);
		out[`${name}.webp`] = canvas.toDataURL('image/webp', quality);
		stage.dispose();
	}
	return out;
}
