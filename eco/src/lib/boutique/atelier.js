/**
 * The jewelry designer's own room: the jewel that is being made lies on velvet in an
 * arched pearl frame, on a counter with jars full of beads. The landing page and the
 * designer show the same room with different measurements, see `studio-layouts.js`.
 */
import * as THREE from 'three';
import {
	K,
	V,
	mixc,
	barbGrad,
	mesh,
	paint,
	rbox,
	tube,
	gradBox,
	pearls,
	pearlLine,
	bigBow,
	crown,
	heart,
	awning,
	tuft,
	plinth,
	nameplate,
	bake
} from './kit.js';
import { arch, outline } from './arch.js';
import { createJewel, pieceOf } from './jewel.js';
import { createStage, spring, breathe, START_TIME } from './stage.js';
import { jewelSpot } from './studio-layouts.js';

/** The arched frame with velvet instead of a picture. */
function velvetFrame(M, { w, h }) {
	const frame = new THREE.Group();
	const back = new THREE.ExtrudeGeometry(arch(w, h), {
		depth: 0.2,
		bevelEnabled: true,
		bevelThickness: 0.16,
		bevelSize: 0.34,
		bevelSegments: 3,
		curveSegments: 24
	});
	paint(back, (x, y) => barbGrad(y));
	const board = mesh(back, M.satin);
	board.position.z = -0.32;
	const lining = mesh(new THREE.ShapeGeometry(arch(w, h), 24), M.velvet, false);
	lining.position.z = 0.05;
	frame.add(
		board,
		lining,
		tube(outline(arch(w, h), 110, 0.1), 0.07, M.gold, true, 160),
		tube(outline(arch(w, h, 0.36), 110, 0), 0.075, M.gold, true, 160),
		pearlLine(M, outline(arch(w, h, 0.19), 110, 0.12), 0.085, true, 2.08)
	);
	return bake(frame);
}

/** A counter with a satin front, seen from above and in front. */
function counter(M, { w, h, d, z }) {
	const table = new THREE.Group();
	const front = gradBox(M, w, h, d, 0.2, (y) => mixc(K.wine, K.hot, y));
	front.position.set(0, -h / 2 - 0.12, z);
	const top = mesh(rbox(w, 0.24, d + 0.5, 0.1), M.counter);
	top.position.set(0, -0.12, z);
	table.add(front, top);
	const edge = z + d / 2;
	for (const [y, out] of [
		[-0.02, 0.26],
		[-0.27, 0.24]
	]) {
		const trim = mesh(rbox(w, 0.08, 0.1, 0.035), M.gold);
		trim.position.set(0, y, edge + out);
		table.add(trim);
	}
	// Strings of pearls along the front
	const width = 2.35;
	const points = [];
	for (let x = -Math.floor(w / width / 2) * width; x < w / 2 - width; x += width) {
		for (let i = 0; i < 13; i++) {
			const t = i / 13;
			points.push(V(x + t * width, -0.42 - Math.sin(t * Math.PI) * 0.55, edge + 0.12));
		}
	}
	table.add(pearls(M, points, 0.085));
	return bake(table);
}

const random = (seed) => () => {
	seed = (seed * 16807) % 2147483647;
	return seed / 2147483647;
};

/** A glass jar full of one kind of bead. The origin is its foot. */
function jar(M, component, { s, h }, seed) {
	const whole = new THREE.Group();
	const profile = [
		[0, 0.02],
		[0.6, 0.02],
		[0.72, 0.12],
		[0.74, h * 0.5],
		[0.72, h - 0.2],
		[0.55, h],
		[0.55, h + 0.1]
	].map(([r, y]) => new THREE.Vector2(r, y));
	const glass = mesh(new THREE.LatheGeometry(profile, 40), M.glass, false, false);
	glass.renderOrder = 1;

	const { geometry, material } = pieceOf(M, component);
	const shape = geometry.type === 'SphereGeometry' && !material.vertexColors;
	const r = 0.165;
	const next = random(seed);
	const spots = [];
	for (let y = r + 0.06, layer = 0; y < h * 0.8; y += r * 1.62, layer++) {
		for (const [count, radius] of [
			[11, 0.52],
			[6, 0.27]
		]) {
			// What is deep inside the jar is never seen.
			if (radius < 0.5 && y < h * 0.8 - r * 3) continue;
			for (let i = 0; i < count; i++) {
				const a = ((i + (layer % 2) / 2) / count) * Math.PI * 2 + next() * 0.16;
				spots.push(V(Math.cos(a) * radius, y + (next() - 0.5) * 0.09, Math.sin(a) * radius));
			}
		}
	}
	const beads = new THREE.InstancedMesh(
		shape ? M.pearlShape.large : geometry,
		material,
		spots.length
	);
	const one = new THREE.Object3D();
	spots.forEach((spot, i) => {
		one.position.copy(spot);
		one.rotation.set(next() * 6, next() * 6, 0);
		one.scale.setScalar(r);
		one.updateMatrix();
		beads.setMatrixAt(i, one.matrix);
	});
	beads.castShadow = beads.receiveShadow = true;

	const lid = new THREE.CylinderGeometry(0.62, 0.66, 0.2, 40);
	paint(lid, (x, y) => mixc(K.rasp, K.blush, y));
	const top = mesh(lid, M.satin);
	top.position.y = h + 0.18;
	const knob = heart(0.24, M.gold, { n: 40, m: 8 });
	knob.position.y = h + 0.5;
	const ring = (radius, y) => {
		const hoop = mesh(new THREE.TorusGeometry(radius, 0.035, 8, 48), M.gold);
		hoop.rotation.x = Math.PI / 2;
		hoop.position.y = y;
		return hoop;
	};
	whole.add(glass, beads, top, knob, ring(0.66, h + 0.09), ring(0.63, h + 0.28), ring(0.72, 0.1));
	whole.scale.setScalar(s);
	return bake(whole);
}

/**
 * Resolves once the first image is drawn, or to null when WebGL is unavailable.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {import('./stage.js').StageOptions & {
 *   layout: { wide: object, tall: object },
 *   tall?: boolean,
 *   design?: import('./jewel.js').Design,
 *   jars?: import('$lib/types/jewelry').JewelryComponent[],
 *   sign?: string,
 *   turns?: boolean
 * }} options  `jars` are the beads in the jars, from the frame outwards and from right to
 *   left; pressing one calls `onHit('jar <id>')`. With `turns` the visitor can turn the
 *   frame by dragging it.
 */
export async function mountAtelier(
	canvas,
	{ layout, tall = false, design, jars = [], sign, turns = true, onDrag, ...options }
) {
	const D = tall ? layout.tall : layout.wide;
	const springs = { turn: spring(0, 40, 8) };
	let jewel;

	const stage = await createStage(
		canvas,
		async (root, M) => {
			M.velvet = new THREE.MeshPhysicalMaterial({
				color: '#9c1150',
				roughness: 0.85,
				sheen: 1,
				sheenRoughness: 0.35,
				sheenColor: new THREE.Color('#ff7fae'),
				envMapIntensity: 0.55
			});
			M.counter = new THREE.MeshPhysicalMaterial({
				color: '#ffd3e0',
				roughness: 0.22,
				metalness: 0.05,
				clearcoat: 0.8,
				clearcoatRoughness: 0.12
			});
			M.glass = new THREE.MeshPhysicalMaterial({
				color: '#ffeef4',
				roughness: 0.03,
				metalness: 0,
				clearcoat: 1,
				transparent: true,
				opacity: 0.2,
				depthWrite: false,
				envMapIntensity: 1.6
			});

			const wall = tuft(M, D.wall);
			wall.position.set(0, D.wall.y, -4.5);
			root.add(wall, counter(M, D.counter));
			await breathe();
			if (D.awning) {
				root.add(bake(awning(M, D.awning)));
				await breathe();
			}
			let bow, topCrown;
			if (D.bow) {
				bow = bake(bigBow(M, D.bow));
				bow.position.set(D.awning ? 0 : D.x, D.bow.y, D.bow.z);
				const { R, y, z } = D.crown;
				topCrown = bake(crown(M, { R, h: R * 1.5 }));
				topCrown.position.set(bow.position.x, y, z);
				root.add(bow, topCrown);
				await breathe();
			}

			const stand = new THREE.Group();
			stand.position.set(D.x, 0, D.frame.z);
			const frame = velvetFrame(M, D.frame);
			frame.position.y = D.frame.y;
			stand.add(frame, bake(plinth(M, { ...D.stand, tiers: 1 })));
			const spot = jewelSpot(D);
			jewel = createJewel(M, spot);
			springs.move = jewel.move;
			jewel.group.position.set(0, spot.y, spot.z - D.frame.z);
			stand.add(jewel.group);
			root.add(stand);
			if (design) jewel.update(design, false);
			await breathe();

			// Right to left, like everything on the site
			let used = 0;
			for (const place of D.jars) {
				for (const side of [1, -1]) {
					const component = jars[used++];
					if (!component) continue;
					const glass = jar(M, component, place, 11 + used * 7);
					glass.position.set(D.x + side * place.x, 0, place.z);
					glass.name = `jar ${component.id}`;
					root.add(glass);
				}
			}
			await breathe();
			if (D.sign && sign) {
				const plate = nameplate(M, D.sign);
				plate.position.set(D.x, D.sign.y, D.sign.z);
				plate.userData.write(sign);
				root.add(plate);
			}
			const lamp = new THREE.PointLight('#ffe2bd', 60, 20, 1.5);
			lamp.position.set(D.x, D.lamp, 3.5);
			root.add(lamp);

			return {
				view: D.view,
				springs,
				tick(time) {
					const t = time - START_TIME;
					jewel.tick();
					stand.rotation.y = springs.turn.x;
					jewel.group.rotation.z = Math.sin(t * 0.8) * 0.008;
					if (bow) bow.rotation.z = Math.sin(time * 0.7) * 0.008;
					if (topCrown) topCrown.rotation.y = time * 0.25;
				}
			};
		},
		{
			...options,
			onDrag(dx, done) {
				if (turns) {
					springs.turn.t = done ? 0 : Math.max(-1.1, Math.min(1.1, dx * 0.008));
					stage.kick();
				}
				onDrag?.(dx, done);
			}
		}
	);
	if (!stage) return null;

	return {
		internals: stage.internals,
		/** @param {import('./jewel.js').Design} next */
		update(next) {
			jewel.update(next);
			stage.redraw();
		},
		dispose: stage.dispose
	};
}
