/**
 * The jewel of the designer in 3D: beads, letters, charms and pendants made from the
 * records of the catalogue, strung where `jewelLayout.ts` says.
 *
 * Every piece is built to fit a circle of radius 1 around the origin and faces +z. The
 * charms the shop sells have a shape of their own here; for a new one, the drawing in the
 * catalogue is given some depth.
 */
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { V, mesh, paint, mixc, text3d, heart, tube, pearls } from './kit.js';
import { slotsOf, frameOf, claspAngle, isBracelet, RING } from '$lib/utils/jewelLayout';
import { prepareSvgForRendering } from '$lib/utils/svgSanitizer';
import { spring } from './stage.js';

const TURN = Math.PI * 2;

/* ---------- materials ---------- */

/** The colour a record is drawn with in the catalogue */
const drawnColor = ({ svgElement }) =>
	/(?:fill|stroke)="(#[0-9a-f]{3,6})"/i.exec(svgElement ?? '')?.[1] ?? '#e0246f';

/** Adds what jewels are made of to the material set of a scene. */
function jewelMaterials(M) {
	if (M.jewel) return M.jewel;
	const colored = new Map();
	const once = (key, make) => {
		if (!colored.has(key)) colored.set(key, make());
		return colored.get(key);
	};
	return (M.jewel = {
		/** Lighter than the gold of the frames, which turns brown on a large round bead */
		gold: new THREE.MeshStandardMaterial({
			color: '#ffdf8c',
			metalness: 0.88,
			roughness: 0.2,
			envMapIntensity: 1.3,
			emissive: '#b06f0a',
			emissiveIntensity: 0.32
		}),
		silver: new THREE.MeshStandardMaterial({
			color: '#eef1f6',
			metalness: 1,
			roughness: 0.16,
			envMapIntensity: 1.2
		}),
		wood: new THREE.MeshPhysicalMaterial({
			vertexColors: true,
			roughness: 0.55,
			clearcoat: 0.35,
			clearcoatRoughness: 0.4
		}),
		ink: new THREE.MeshPhysicalMaterial({
			color: '#7c0c3c',
			roughness: 0.25,
			clearcoat: 1,
			clearcoatRoughness: 0.1
		}),
		enamel: (color) =>
			once(`enamel ${color}`, () => {
				return new THREE.MeshPhysicalMaterial({
					color,
					roughness: 0.18,
					clearcoat: 1,
					clearcoatRoughness: 0.05
				});
			}),
		crystal: (color) =>
			once(`crystal ${color}`, () => {
				return new THREE.MeshPhysicalMaterial({
					color,
					emissive: color,
					emissiveIntensity: 0.22,
					roughness: 0.04,
					metalness: 0.25,
					clearcoat: 1,
					clearcoatRoughness: 0.02,
					envMapIntensity: 1.7,
					flatShading: true
				});
			})
	});
}

function materialOf(M, component) {
	const J = jewelMaterials(M);
	const made = `${component.material} ${component.color}`.toLowerCase();
	if (/פנינה|pearl/.test(made)) return M.pearl;
	if (/קריסטל|crystal/.test(made)) return J.crystal(drawnColor(component));
	if (/עץ|wood/.test(made)) return J.wood;
	if (/זהב|gold/.test(made)) return J.gold;
	if (/כסף|silver/.test(made)) return J.silver;
	return J.enamel(drawnColor(component));
}

/* ---------- beads ---------- */

/** A cut stone: rows of flat facets that get smaller towards the hole */
function facets() {
	const profile = [
		[0, -0.9],
		[0.42, -0.9],
		[0.82, -0.56],
		[1, -0.2],
		[1, 0.2],
		[0.82, 0.56],
		[0.42, 0.9],
		[0, 0.9]
	].map(([r, y]) => new THREE.Vector2(r, y));
	const cut = new THREE.LatheGeometry(profile, 9);
	cut.rotateX(0.5);
	cut.rotateZ(0.35);
	return cut;
}

function woodGrain() {
	const ball = new THREE.SphereGeometry(1, 36, 28);
	const [dark, light] = [new THREE.Color('#7d4a22'), new THREE.Color('#c98d52')];
	return paint(ball, (x, y, z) => {
		const ring = Math.sin((y * 9 + Math.sin(x * 5) * 0.7 + z * 1.6) * 2.4);
		return mixc(dark, light, 0.5 + ring * 0.38);
	});
}

function letterBead(M, letter) {
	const J = jewelMaterials(M);
	const profile = [
		[0, -0.42],
		[0.86, -0.42],
		[0.98, -0.3],
		[1, 0],
		[0.98, 0.3],
		[0.86, 0.42],
		[0.74, 0.34],
		[0, 0.34]
	].map(([r, y]) => new THREE.Vector2(r, y));
	const coin = new THREE.LatheGeometry(profile, 40);
	coin.rotateX(Math.PI / 2);
	const text = text3d(M, letter.toUpperCase(), {
		size: 1.25,
		depth: 0.1,
		mat: J.ink,
		maxW: 1.15,
		maxH: 1.08
	});
	text.position.z = 0.33;
	const bead = new THREE.Group();
	bead.add(mesh(coin, J.gold), text);
	return bead;
}

function bead(M, component) {
	const letter = component.letterValue || (component.isLetterBead && component.name[0]);
	if (letter) return letterBead(M, letter);
	const material = materialOf(M, component);
	const J = jewelMaterials(M);
	const shapes = (J.shapes ??= {
		round: new THREE.SphereGeometry(1, 36, 26),
		cut: facets(),
		wood: woodGrain()
	});
	const shape =
		material === J.wood ? shapes.wood : material.flatShading ? shapes.cut : shapes.round;
	return mesh(shape, material);
}

/* ---------- charms and pendants ---------- */

const group = (...parts) => {
	const whole = new THREE.Group();
	whole.add(...parts);
	return whole;
};
const moved = (part, x, y, z = 0, turn = 0) => {
	part.position.set(x, y, z);
	part.rotation.z = turn;
	return part;
};
const ball = (material, r, x = 0, y = 0, z = 0, flat = 1) => {
	const part = mesh(new THREE.SphereGeometry(r, 24, 18), material);
	part.scale.z = flat;
	return moved(part, x, y, z);
};
const hoop = (material, r, thickness) =>
	mesh(new THREE.TorusGeometry(r, thickness, 12, 56), material);
/** A rounded bar between two points */
function bar(material, [x1, y1], [x2, y2], r) {
	const part = mesh(new THREE.CapsuleGeometry(r, Math.hypot(x2 - x1, y2 - y1), 5, 14), material);
	return moved(part, (x1 + x2) / 2, (y1 + y2) / 2, 0, Math.atan2(y2 - y1, x2 - x1) - Math.PI / 2);
}
/** A flat shape with soft edges, the same from behind */
function plate(material, shape, depth = 0.16, edge = 0.09) {
	const geometry = new THREE.ExtrudeGeometry(shape, {
		depth,
		bevelEnabled: true,
		bevelThickness: edge,
		bevelSize: edge,
		bevelOffset: -edge,
		bevelSegments: 4,
		curveSegments: 20
	});
	geometry.translate(0, 0, -depth / 2);
	return mesh(geometry, material);
}
const ribbon = (material, points, r, closed = false) =>
	tube(
		points.map(([x, y, z = 0]) => V(x, y, z)),
		r,
		material,
		closed,
		closed ? 120 : 48
	);

const CHARMS = [
	[
		/לב|heart/i,
		(M, gem) => {
			const front = heart(0.96, gem, { n: 64, m: 14 });
			const back = heart(0.96, gem, { n: 64, m: 14 });
			back.rotation.y = Math.PI;
			return group(front, back);
		}
	],
	[
		/מגן|star of david/i,
		(M, gem) => {
			const corners = (up) =>
				[0, 1, 2].map((i) => {
					const a = (i / 3) * TURN + (up ? Math.PI / 2 : -Math.PI / 2);
					return [Math.cos(a) * 0.93, Math.sin(a) * 0.93];
				});
			const sides = [true, false].flatMap((up) => {
				const c = corners(up);
				return c.map((point, i) => {
					const side = bar(gem, point, c[(i + 1) % 3], 0.085);
					side.position.z = up ? 0.04 : -0.04;
					return side;
				});
			});
			return group(...sides);
		}
	],
	[
		/כוכב|star/i,
		(M, gem) => {
			const shape = new THREE.Shape(
				Array.from({ length: 10 }, (_, i) => {
					const a = Math.PI / 2 + (i / 10) * TURN;
					const r = i % 2 ? 0.46 : 1.04;
					return new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
				})
			);
			return plate(gem, shape, 0.12, 0.16);
		}
	],
	[
		/פרפר|butterfly/i,
		(M, gem) => {
			const wing = (points) => {
				const curve = new THREE.CatmullRomCurve3(
					points.map(([x, y]) => V(x, y)),
					true
				);
				return new THREE.Shape(curve.getPoints(48).map((p) => new THREE.Vector2(p.x, p.y)));
			};
			const wings = [1, -1].flatMap((side) => {
				const upper = [
					[0.06, 0.04],
					[0.3, 0.62],
					[0.78, 0.8],
					[0.98, 0.5],
					[0.72, 0.1],
					[0.3, -0.04]
				];
				const lower = [
					[0.06, -0.02],
					[0.42, -0.1],
					[0.72, -0.36],
					[0.62, -0.76],
					[0.3, -0.62]
				];
				return [upper, lower].map((points) => {
					const half = plate(gem, wing(points.map(([x, y]) => [x * side, y])), 0.08, 0.07);
					half.rotation.y = -side * 0.28;
					return half;
				});
			});
			const feelers = [1, -1].map((side) =>
				ribbon(
					gem,
					[
						[0, 0.4],
						[side * 0.1, 0.64],
						[side * 0.24, 0.8]
					],
					0.03
				)
			);
			const jewels = [1, -1].map((side) => ball(M.pearl, 0.12, side * 0.62, 0.48, 0.2));
			return group(...wings, ...feelers, ...jewels, bar(gem, [0, 0.36], [0, -0.52], 0.09));
		}
	],
	[
		/עץ|tree/i,
		(M, gem) => {
			const branches = [
				[0.62, 0.55],
				[0.28, 0.74],
				[0.74, 0.18],
				[0.46, 0.34]
			].flatMap(([x, y]) =>
				[1, -1].map((side) =>
					ribbon(
						gem,
						[
							[0, -0.35],
							[side * x * 0.35, -0.02],
							[side * x, y]
						],
						0.042
					)
				)
			);
			const roots = [1, -1].map((side) =>
				ribbon(
					gem,
					[
						[0, -0.5],
						[side * 0.16, -0.72],
						[side * 0.44, -0.8]
					],
					0.05
				)
			);
			const leaves = [];
			for (let i = 0; i < 19; i++) {
				const a = Math.PI * (0.03 + (i / 18) * 0.94);
				const r = i % 2 ? 0.7 : 0.48;
				leaves.push(V(Math.cos(a) * r, Math.sin(a) * r + 0.06, 0.05));
			}
			const crown = pearls(M, leaves, 0.085);
			crown.material = gem;
			return group(
				hoop(gem, 0.91, 0.085),
				...branches,
				...roots,
				crown,
				bar(gem, [0, 0.6], [0, -0.72], 0.08)
			);
		}
	],
	[
		/חמסה|hamsa/i,
		(M, gem) => {
			const J = jewelMaterials(M);
			const fingers = [
				[-0.27, -0.72, 0.13],
				[0, -0.86, 0.14],
				[0.27, -0.72, 0.13]
			].map(([x, y, r]) => bar(gem, [x, 0.1], [x, y], r));
			const thumbs = [1, -1].map((side) =>
				ribbon(
					gem,
					[
						[side * 0.34, 0.34],
						[side * 0.56, 0.02],
						[side * 0.62, -0.28],
						[side * 0.84, -0.42]
					],
					0.12
				)
			);
			const palm = ball(gem, 0.56, 0, 0.32, 0, 0.42);
			return group(
				palm,
				...fingers,
				...thumbs,
				ball(M.pearl, 0.27, 0, 0.3, 0.16, 0.5),
				ball(J.enamel('#2f6fe0'), 0.19, 0, 0.3, 0.26, 0.5),
				ball(J.enamel('#10142c'), 0.09, 0, 0.3, 0.34, 0.5)
			);
		}
	],
	[
		/עין|eye/i,
		(M) => {
			const J = jewelMaterials(M);
			return group(
				ball(J.enamel('#1c45c4'), 0.95, 0, 0, 0, 0.36),
				ball(J.enamel('#ffffff'), 0.62, 0, 0, 0.2, 0.32),
				ball(J.enamel('#58b2ff'), 0.42, 0, 0, 0.31, 0.3),
				ball(J.enamel('#10142c'), 0.21, 0, 0, 0.4, 0.32),
				hoop(M.gold, 0.95, 0.06)
			);
		}
	],
	[
		/עוגן|anchor/i,
		(M, gem) => {
			const arms = [];
			for (let i = 0; i <= 10; i++) {
				const a = Math.PI * (1.08 + (i / 10) * 0.84);
				arms.push([Math.cos(a) * 0.7, Math.sin(a) * 0.72 - 0.14]);
			}
			const flukes = [1, -1].map((side) => {
				const tip = mesh(new THREE.ConeGeometry(0.17, 0.34, 18), gem);
				tip.scale.z = 0.6;
				return moved(tip, side * 0.7, -0.24, 0, side * -0.32);
			});
			return group(
				moved(hoop(gem, 0.17, 0.065), 0, 0.76),
				bar(gem, [0, 0.52], [0, -0.82], 0.095),
				bar(gem, [-0.36, 0.34], [0.36, 0.34], 0.08),
				ribbon(gem, arms, 0.095),
				...flukes
			);
		}
	],
	[
		/מפתח|key/i,
		(M, gem) =>
			group(
				moved(hoop(gem, 0.3, 0.09), 0, 0.6),
				bar(gem, [0, 0.24], [0, -0.88], 0.085),
				bar(gem, [0, -0.6], [0.3, -0.6], 0.075),
				bar(gem, [0, -0.84], [0.36, -0.84], 0.075),
				ball(M.pearl, 0.13, 0, 0.6)
			)
	],
	[
		/אינפיניטי|infinity/i,
		(M, gem) => {
			const points = Array.from({ length: 40 }, (_, i) => {
				const a = (i / 40) * TURN;
				const s = 0.9 / (1 + Math.sin(a) ** 2);
				return [Math.cos(a) * s, Math.sin(a) * Math.cos(a) * s * 1.25, Math.sin(a) * 0.08];
			});
			return ribbon(gem, points, 0.105, true);
		}
	]
];

/** Gives the drawing of a charm depth. An unreadable drawing becomes a plain drop. */
function drawn(gem, svg) {
	const whole = new THREE.Group();
	try {
		const { paths } = new SVGLoader().parse(
			`<svg xmlns="http://www.w3.org/2000/svg">${prepareSvgForRendering(svg)}</svg>`
		);
		for (const path of paths) {
			const { fill, stroke, strokeWidth } = path.userData.style;
			if (fill && fill !== 'none') {
				for (const shape of SVGLoader.createShapes(path)) {
					whole.add(mesh(new THREE.ExtrudeGeometry(shape, { depth: 2, bevelEnabled: false }), gem));
				}
			} else if (stroke && stroke !== 'none') {
				for (const line of path.subPaths) {
					const points = line.getPoints(10).map((p) => V(p.x, p.y, 1));
					if (points.length > 1) whole.add(tube(points, Math.max(0.6, strokeWidth / 2), gem));
				}
			}
		}
		const box = new THREE.Box3().setFromObject(whole);
		if (!box.isEmpty()) {
			const { center, radius } = box.getBoundingSphere(new THREE.Sphere());
			for (const part of whole.children) part.position.sub(center);
			// The drawing's y goes down. Turning it over, instead of mirroring, keeps its faces.
			whole.rotation.x = Math.PI;
			whole.scale.setScalar(1 / radius);
			return group(whole);
		}
	} catch (error) {
		console.warn('A drawing of the catalogue could not be read', error);
	}
	return ball(gem, 0.9);
}

function charm(M, component) {
	const gem = materialOf(M, component);
	const known = CHARMS.find(([name]) => name.test(component.name));
	return known ? known[1](M, gem) : drawn(gem, component.svgElement);
}

/** One piece of the catalogue. Copies share their geometry. */
export function pieceOf(M, component) {
	const J = jewelMaterials(M);
	const made = (J.made ??= new Map());
	if (!made.has(component.id)) {
		made.set(component.id, component.type === 'bead' ? bead(M, component) : charm(M, component));
	}
	return made.get(component.id).clone();
}

/* ---------- the jewel ---------- */

/** The wires that are drawn in a template, in its coordinates */
function wiresOf(template) {
	const { paths } = new SVGLoader().parse(prepareSvgForRendering(template.svgTemplate));
	return paths
		.filter(({ userData }) => userData.style.stroke && userData.style.stroke !== 'none')
		.flatMap((path) => path.subPaths)
		.map((line) => line.getSpacedPoints(48))
		.filter((points) => {
			const box = new THREE.Box2().setFromPoints(points).getSize(new THREE.Vector2());
			return Math.hypot(box.x, box.y) > 80;
		});
}

function clasp(M) {
	return group(
		bar(M.gold, [-0.26, 0], [0.26, 0], 0.15),
		moved(hoop(M.gold, 0.13, 0.045), -0.5, 0),
		moved(hoop(M.gold, 0.13, 0.045), 0.5, 0)
	);
}

/**
 * @typedef {object} Design
 * @property {import('$lib/types/jewelry').JewelryTemplate} template
 * @property {Map<string, import('$lib/types/jewelry').JewelryComponent>} placed
 * @property {number} [wrist]      in centimetres
 * @property {string} [selected]   the place that is being filled
 * @property {boolean} [marks]     shows which places are empty
 */

/**
 * The jewel, centred on the origin in the plane z = 0. `size` is half of its larger side,
 * without what hangs from it. `update(design)` strings it anew; the pieces slide to their
 * places while the spring `move`, which belongs in the springs of the scene, is moving.
 */
export function createJewel(M, { size }) {
	const J = jewelMaterials(M);
	const jewel = new THREE.Group();
	const wires = new THREE.Group();
	const lock = clasp(M);
	lock.visible = false;
	const halo = mesh(new THREE.TorusGeometry(1, 0.075, 10, 56), M.glow, false, false);
	jewel.add(wires, lock, halo);
	const emptyMark = group(hoop(M.gold, 0.6, 0.07), ball(J.enamel('#ff9dbb'), 0.5, 0, 0, -0.1, 0.3));
	const ring = new THREE.TorusGeometry(0.13, 0.035, 8, 24);
	const move = spring(1, 90, 13);
	/** slot id -> { node, holds, from, to } */
	const places = new Map();
	let strung = null;

	function hangPiece(piece) {
		const link = mesh(ring, M.gold);
		link.position.y = -0.1;
		link.rotation.y = 0.9;
		piece.position.y = -1.22;
		return group(link, piece);
	}
	const pose = (x, y, z, scale, turn) => ({ x, y, z, scale, turn });
	function place(object, from, to, t) {
		const mix = (key) => from[key] + (to[key] - from[key]) * t;
		object.position.set(mix('x'), mix('y'), mix('z'));
		object.scale.setScalar(Math.max(0.0001, mix('scale')));
		object.rotation.z = mix('turn');
	}
	const now = ({ from, to }) => {
		const t = move.x;
		return pose(
			...['x', 'y', 'z', 'scale', 'turn'].map((key) => from[key] + (to[key] - from[key]) * t)
		);
	};
	const haloPose = { from: pose(0, 0, 0, 0, 0), to: pose(0, 0, 0, 0, 0) };

	function string(template, k, frame) {
		for (const wire of [...wires.children]) {
			wire.geometry.dispose();
			wires.remove(wire);
		}
		if (isBracelet(template)) {
			wires.add(mesh(new THREE.TorusGeometry(RING.r * k, 0.035, 8, 120), M.gold));
			return;
		}
		for (const points of wiresOf(template)) {
			const path = points.map((p) => V((p.x - frame.x) * k, (frame.y - p.y) * k));
			const closed = path[0].distanceTo(path[path.length - 1]) < 0.05;
			wires.add(tube(closed ? path.slice(0, -1) : path, 0.035, M.gold, closed, 120));
		}
	}

	/** @param {Design} design */
	function update({ template, placed, wrist = 17, selected, marks = false }, slide = true) {
		const frame = frameOf(template);
		const k = size / frame.half;
		if (strung !== template) string(template, k, frame);
		const same = strung === template;
		strung = template;

		const round = isBracelet(template);
		lock.visible = round;
		if (round) {
			const angle = claspAngle(template, placed, wrist);
			lock.position.set(Math.sin(angle) * RING.r * k, -Math.cos(angle) * RING.r * k, 0);
			lock.rotation.z = angle;
		}

		const seen = new Set();
		let chosen = null;
		for (const slot of slotsOf(template, placed, wrist)) {
			const component = placed.get(slot.id);
			const letter = component?.isLetterBead;
			const to = pose(
				(slot.x - frame.x) * k,
				(frame.y - slot.y) * k,
				0,
				slot.r * k,
				letter || !component ? slot.lean : slot.lean * 0.6
			);
			if (slot.id === selected) {
				const drop = slot.hangs ? to.scale * 1.22 : 0;
				chosen = pose(to.x, to.y - drop, component ? 0.1 : 0.05, to.scale * 1.12, 0);
			}
			if (!component && !marks) continue;
			seen.add(slot.id);
			const holds = component?.id ?? '';
			let spot = places.get(slot.id);
			if (!spot || spot.holds !== holds) {
				if (spot) jewel.remove(spot.node);
				const piece = component ? pieceOf(M, component) : emptyMark.clone();
				const node = slot.hangs ? hangPiece(piece) : piece;
				jewel.add(node);
				// A new piece grows in its place.
				spot = { node, holds, from: { ...to, scale: component ? 0 : to.scale } };
				places.set(slot.id, spot);
			} else spot.from = same ? now(spot) : to;
			spot.to = to;
		}
		for (const [id, { node }] of places) {
			if (seen.has(id)) continue;
			jewel.remove(node);
			places.delete(id);
		}

		haloPose.from = haloPose.to.scale ? now(haloPose) : (chosen ?? haloPose.to);
		haloPose.to = chosen ?? pose(0, 0, 0, 0, 0);
		halo.visible = Boolean(chosen);

		move.t = 1;
		move.v = 0;
		move.x = slide ? 0 : 1;
	}

	function tick() {
		for (const { node, from, to } of places.values()) place(node, from, to, move.x);
		place(halo, haloPose.from, haloPose.to, Math.min(1, move.x));
	}
	return { group: jewel, move, update, tick };
}
