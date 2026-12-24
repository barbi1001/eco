/**
 * The shop front. Closed, it is a facade with two bow-handled doors; open, it
 * shows a crown on a stand and a sign with the name of the current category.
 *
 * `tall` is the phone composition: a narrow house with the BarB sign on the
 * canopy, a crown on the bow and blossoms beside the door.
 */
import * as THREE from 'three';
import {
	K,
	V,
	mixc,
	mesh,
	rbox,
	gradBox,
	goldFrame,
	pearlLine,
	bigBow,
	smallBow,
	pearlBow,
	brandText,
	crown,
	awning,
	pearlTrain,
	bricks,
	tuft,
	plinth,
	nameplate,
	lettersFor,
	sprig,
	bake
} from './kit.js';
import { createStage, spring, breathe } from './stage.js';
import { HOME } from './layouts.js';

const DOOR_SWING = 1.32;

/** One door leaf, hinged on its outer edge. `side` is -1 for the left leaf, 1 for the right. */
function doorLeaf(M, w, h, side) {
	const hinge = new THREE.Group();
	const leaf = new THREE.Group();
	leaf.position.x = (-side * w) / 2;
	hinge.add(leaf);
	hinge.name = 'door';

	leaf.add(gradBox(M, w - 0.04, h, 0.26, 0.07), goldFrame(M, w - 0.3, h - 0.3, 0.055, 0.15));

	const glassW = w * 0.62;
	const glassH = h * 0.34;
	const glassY = h * 0.24;
	const glass = mesh(rbox(glassW, glassH, 0.08, 0.03), M.window, false);
	glass.position.set(0, glassY, 0.12);
	const glassFrame = goldFrame(M, glassW, glassH, 0.045, 0.19);
	glassFrame.position.y = glassY;
	const upright = mesh(rbox(0.06, glassH, 0.07, 0.03), M.gold);
	const crossbar = mesh(rbox(glassW, 0.06, 0.07, 0.03), M.gold);
	upright.position.set(0, glassY, 0.19);
	crossbar.position.set(0, glassY, 0.19);
	leaf.add(glass, glassFrame, upright, crossbar);
	for (const k of [-1, 1]) {
		const half = glassW / 2;
		leaf.add(
			pearlLine(
				M,
				[
					V(k * half * 0.98, glassY + glassH * 0.46, 0.22),
					V(k * half * 0.62, glassY + glassH * 0.2, 0.24),
					V(k * half * 0.06, glassY + glassH * 0.44, 0.22)
				],
				0.042
			)
		);
	}

	const panel = gradBox(M, glassW, glassH, 0.12, 0.05, (y) =>
		mixc(K.hot, K.champ, Math.pow(y, 1.6))
	);
	panel.position.set(0, -h * 0.27, 0.13);
	const panelFrame = goldFrame(M, glassW, glassH, 0.045, 0.19);
	panelFrame.position.y = -h * 0.27;
	leaf.add(panel, panelFrame);

	bake(leaf);

	const handle = bake(smallBow(M, { s: w * 0.2 }));
	handle.position.set(-side * w * 0.265, -h * 0.035, 0.34);
	leaf.add(handle);
	hinge.userData.handle = handle;
	return hinge;
}

async function facade(M, D, tall) {
	const G = new THREE.Group();
	const { width, height, y } = D.door;
	G.add(bricks(M, { ...D.wall, hole: { x: width / 2 + 0.35, y: y + height + 0.1 } }));
	G.add(awning(M, D.awning));
	await breathe();

	const postH = height + 1.4;
	const postY = y + height / 2 + 0.4;
	for (const s of [1, -1]) {
		const x = s * (width / 2 + D.post / 2);
		const post = gradBox(M, D.post, postH, 0.8, 0.12);
		post.position.set(x, postY, 0.25);
		G.add(post);
		for (const q of [-1, 1]) {
			const trim = mesh(rbox(0.1, postH, 0.12, 0.04), M.gold);
			trim.position.set(x + q * D.post * 0.42, postY, 0.68);
			G.add(trim);
		}
		const base = gradBox(M, D.post + 0.34, 0.8, 1.1, 0.12, (t) => mixc(K.wine, K.hot, t));
		base.position.set(x, y + 0.4, 0.3);
		const cap = mesh(rbox(D.post + 0.4, 0.1, 1.16, 0.04), M.gold);
		cap.position.set(x, y + 0.82, 0.3);
		G.add(base, cap);
		if (tall) {
			const branch = sprig(M, { h: 2.5, dir: s, n: 7 });
			branch.position.set(s * 3.35, 4.5, 0.75);
			G.add(branch);
		} else {
			const pearlTie = pearlBow(M, 0.62, 0.085);
			pearlTie.position.set(x, y + 3.7, 0.86);
			G.add(pearlTie);
		}
	}
	if (tall) {
		const sign = brandText(M, 'BARB', { size: 1.15, depth: 0.16 });
		sign.position.set(0, 10.08, 1.74);
		sign.rotation.x = -0.5;
		G.add(sign);
	}

	const stepW = width + D.steps.margin;
	for (const [w, h, d, z, stepY] of [
		[stepW, 0.42, 2.6, 1.0, 0.12],
		[stepW + 1.3, 0.42, 3.8, 1.4, -0.3],
		[stepW + 2.6, 0.42, 5.2, 1.9, -0.72],
		[D.steps.ground, 5, 6.4, 2.4, -3.45]
	]) {
		const step = gradBox(M, w, h, d, 0.1, (t) => mixc(K.rasp, K.hot, t));
		step.position.set(0, stepY, z);
		const edge = mesh(rbox(w + 0.06, 0.09, 0.09, 0.04), M.gold);
		edge.position.set(0, stepY + h / 2 - 0.02, z + d / 2);
		G.add(step, edge);
	}
	await breathe();
	return bake(G);
}

function interior(M, D) {
	const G = new THREE.Group();
	const width = D.door.width + 2.4;
	const height = D.door.height + 1.2;
	const { y } = D.door;
	// Walls and ceiling stop behind the brick front, or their edges would show beside the door.
	const depth = 5.6;
	const middle = -3.2;
	const plane = (w, h, material) => mesh(new THREE.PlaneGeometry(w, h), material);

	const back = tuft(M, { w: width, h: height, s: D.quilt, A: 0.28 });
	back.position.set(0, y + height / 2, -6);
	const floor = plane(
		width,
		6,
		new THREE.MeshPhysicalMaterial({
			color: '#d6286f',
			roughness: 0.18,
			metalness: 0.25,
			clearcoat: 1
		})
	);
	floor.rotation.x = -Math.PI / 2;
	floor.position.set(0, y - 0.02, -2.2);
	const ceiling = plane(
		width,
		depth,
		new THREE.MeshStandardMaterial({
			color: '#ffd9c9',
			emissive: '#ffcfa0',
			emissiveIntensity: 0.4
		})
	);
	ceiling.rotation.x = Math.PI / 2;
	ceiling.position.set(0, y + height, middle);
	G.add(back, floor, ceiling);
	for (const s of [1, -1]) {
		const wall = plane(
			depth,
			height,
			new THREE.MeshStandardMaterial({ color: '#f06c98', roughness: 0.6 })
		);
		wall.rotation.y = (-s * Math.PI) / 2;
		wall.position.set((s * width) / 2, y + height / 2, middle);
		G.add(wall);
	}
	return bake(G);
}

/**
 * Resolves once the first image is drawn, or to null when WebGL is unavailable.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {import('./stage.js').StageOptions & { tall?: boolean, open?: boolean, category?: string }} options
 */
export async function mountHome(
	canvas,
	{ tall = false, open = false, category = '', ...options } = {}
) {
	const D = tall ? HOME.tall : HOME.wide;
	const springs = { door: spring(open ? 1 : 0, 26, 7.5), spin: spring(0, 30, 9) };
	let writeSign;

	const stage = await createStage(
		canvas,
		async (root, M) => {
			const { width, height, y } = D.door;
			root.add(await facade(M, D, tall));
			await breathe();
			root.add(interior(M, D));
			await breathe();

			const bow = bake(bigBow(M, D.bow));
			bow.position.set(0, D.bow.y, 1.5);
			const train = bake(pearlTrain(M, { ...D.train, bow: D.bow, z: 1.5, awning: D.awning }));
			train.position.y = D.bow.y;
			root.add(bow, train);
			let topCrown;
			if (tall) {
				topCrown = bake(crown(M, { R: 1.0, h: 1.5 }));
				topCrown.position.set(0, D.bow.y + 1.02, 2);
				topCrown.rotation.x = 0.1;
				root.add(topCrown);
			}

			await breathe();

			const lamp = new THREE.PointLight('#ffe0b8', 55, 14, 1.6);
			lamp.position.set(0, y + height * 0.86, -1.2);
			const stand = plinth(M, D.stand);
			const prize = bake(crown(M, D.crown));
			prize.position.y = stand.userData.top + 0.06;
			prize.rotation.x = 0.05;
			const display = new THREE.Group();
			display.position.set(0, y, -2.95);
			display.name = 'enter';
			display.add(bake(stand), prize);
			root.add(lamp, display);

			const sign = nameplate(M, D.sign);
			sign.position.set(0, D.sign.y, D.sign.z);
			sign.name = 'enter';
			root.add(sign);
			writeSign = sign.userData.write;
			await lettersFor(category);
			writeSign(category);
			await breathe();

			const leaves = [-1, 1].map((side) => {
				const leaf = doorLeaf(M, width / 2, height, side);
				leaf.position.set((side * width) / 2, y + height / 2, 0.18);
				root.add(leaf);
				return leaf;
			});

			await breathe();

			// Right to left: the bow on the right goes back, the one on the left goes forward.
			const arrows = [1, -1].map((side) => {
				const arrow = bake(smallBow(M, { chev: side, medal: tall }));
				arrow.position.set(side * D.nav.x, D.nav.y, D.nav.z);
				arrow.name = side > 0 ? 'prev' : 'next';
				root.add(arrow);
				return arrow;
			});

			return {
				view: D.view,
				springs,
				tick(time) {
					const opened = springs.door.x;
					leaves[0].rotation.y = opened * DOOR_SWING;
					leaves[1].rotation.y = -opened * DOOR_SWING;
					const wiggle = springs.door.t ? 0 : Math.sin(time * 2.2) * 0.12;
					leaves[0].userData.handle.rotation.z = wiggle;
					leaves[1].userData.handle.rotation.z = -wiggle;

					arrows.forEach((arrow, i) => {
						const side = i ? -1 : 1;
						arrow.visible = opened > 0.02;
						arrow.scale.setScalar(D.nav.size * Math.max(0.001, opened));
						arrow.position.x = side * (D.nav.x + Math.sin(time * 1.4) * 0.1);
					});
					display.visible = opened > 0.01;
					sign.visible = opened > 0.05;
					sign.scale.setScalar(Math.max(0.001, Math.min(1.05, opened)));
					prize.rotation.y = springs.spin.x + Math.sin(time * 0.5) * 0.12;
					lamp.intensity = 20 + 55 * Math.min(1, opened);
					bow.rotation.z = Math.sin(time * 0.7) * 0.008;
					train.rotation.z = Math.sin(time * 1.1) * 0.012;
					if (topCrown) topCrown.rotation.y = Math.sin(time * 0.6) * 0.35;
				}
			};
		},
		options
	);
	if (!stage) return null;

	let swap;
	const spin = (direction = 1) => {
		springs.spin.t += Math.PI * 2 * direction;
		stage.kick();
	};
	return {
		internals: stage.internals,
		spin,
		setOpen(value) {
			springs.door.t = value ? 1 : 0;
			stage.kick();
		},
		/** Spins the crown and changes the sign halfway through. */
		setCategory(name, direction = 1) {
			spin(direction);
			clearTimeout(swap);
			const letters = lettersFor(name).catch(console.error);
			const turn = setTimeout(async () => {
				await letters;
				if (swap !== turn) return;
				writeSign(name);
				stage.redraw();
			}, 260);
			swap = turn;
		},
		dispose() {
			clearTimeout(swap);
			swap = null;
			stage.dispose();
		}
	};
}
