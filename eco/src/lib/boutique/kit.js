/**
 * Building blocks for the 3D boutique: every bow, brick, pearl and crown is
 * generated here from code, so there are no model or texture files to download.
 *
 * Shared conventions: `M` is the material set from `makeMats()`, sizes are in
 * scene units (a door leaf is about 4 wide), and anything built with `M.satin`
 * must be passed through `paint()` first because its colour lives on the vertices.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Font } from 'three/examples/jsm/loaders/FontLoader.js';
import fontData from './font.json';
import { joined } from './arabic.js';
import monogramData from './monogram.json';

const font = new Font(fontData);
/** The shop's own swash capitals. Only the letters of BARB were drawn. */
const monogram = new Font(monogramData);

const C = {
	wine: '#7c0c3c',
	rasp: '#a30d4f',
	hot: '#e0246f',
	pink: '#ff83a8',
	blush: '#ffb7cb',
	champ: '#fff3cf',
	gold: '#ffd676',
	pearl: '#fff3ef'
};
const col = (h) => new THREE.Color(h);
export const mixc = (a, b, t) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));
export const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);

/** Studio lighting: a small painted room rendered once into an environment map. */
export function makeEnv(renderer) {
	const s = new THREE.Scene();
	const g = new THREE.SphereGeometry(50, 48, 32),
		p = g.attributes.position,
		c = [];
	const stops = [
		[-1, '#3d0420'],
		[-0.45, '#94114a'],
		[-0.08, '#f0518c'],
		[0.08, '#ffb9c9'],
		[0.3, '#fff0d2'],
		[0.6, '#ffd9dd'],
		[1, '#fff7e6']
	].map(([y, h]) => [y, col(h)]);
	for (let i = 0; i < p.count; i++) {
		const y = p.getY(i) / 50;
		let k = 0;
		while (k < stops.length - 2 && y > stops[k + 1][0]) k++;
		const [y0, c0] = stops[k],
			[y1, c1] = stops[k + 1];
		const m = mixc(c0, c1, (y - y0) / (y1 - y0));
		c.push(m.r, m.g, m.b);
	}
	g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
	s.add(
		new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }))
	);
	const box = (x, y, z, w, h, hex, k) => {
		const m = new THREE.Mesh(
			new THREE.PlaneGeometry(w, h),
			new THREE.MeshBasicMaterial({ color: col(hex).multiplyScalar(k), side: THREE.DoubleSide })
		);
		m.position.set(x, y, z);
		m.lookAt(0, 0, 0);
		s.add(m);
	};
	box(-22, 24, 22, 20, 12, '#fff6e2', 7);
	box(24, 16, 20, 8, 22, '#ffe3ea', 4);
	box(0, 34, -4, 30, 8, '#fff3d6', 4);
	box(-30, 2, 6, 5, 26, '#ffd3a0', 3);
	box(6, 8, 34, 26, 3, '#fff2cf', 3);
	box(0, -2, 46, 60, 26, '#ffe9c2', 1.25);
	box(-12, 3, 40, 5, 22, '#fffaf0', 3.2);
	const pm = new THREE.PMREMGenerator(renderer);
	const t = pm.fromScene(s, 0.02).texture;
	pm.dispose();
	return t;
}
/** The shared material set. Created per scene so it can be disposed with it. */
export function makeMats() {
	const ph = (o) => new THREE.MeshPhysicalMaterial(o);
	const satin = () =>
		ph({
			vertexColors: true,
			roughness: 0.3,
			metalness: 0.42,
			clearcoat: 0.5,
			clearcoatRoughness: 0.2,
			sheen: 0.35,
			sheenColor: col('#ffd4e2'),
			sheenRoughness: 0.45
		});
	return {
		pearlShape: {
			small: new THREE.SphereGeometry(1, 10, 7),
			large: new THREE.SphereGeometry(1, 20, 14)
		},
		satin: satin(),
		/** For thin shells that are seen from inside too. */
		satinBoth: Object.assign(satin(), { side: THREE.DoubleSide }),
		gold: new THREE.MeshStandardMaterial({
			color: C.gold,
			metalness: 1,
			roughness: 0.17,
			envMapIntensity: 1.25
		}),
		goldText: new THREE.MeshStandardMaterial({
			color: '#ffe39a',
			metalness: 0.9,
			roughness: 0.24,
			envMapIntensity: 1.3,
			emissive: '#8a4a00',
			emissiveIntensity: 0.18
		}),
		pearl: ph({
			color: C.pearl,
			roughness: 0.16,
			metalness: 0.02,
			clearcoat: 1,
			clearcoatRoughness: 0.06,
			iridescence: 0.55,
			iridescenceIOR: 1.32,
			sheen: 0.6,
			sheenColor: col('#ffb4cc')
		}),
		glow: new THREE.MeshStandardMaterial({
			color: '#ffe9b0',
			emissive: '#ffcf6b',
			emissiveIntensity: 0.95,
			roughness: 0.35
		}),
		window: new THREE.MeshStandardMaterial({
			color: '#ffe9cf',
			emissive: '#ffcf6b',
			emissiveIntensity: 0.35,
			roughness: 0.35
		}),
		brick: ph({ roughness: 0.42, metalness: 0.05, clearcoat: 0.35, clearcoatRoughness: 0.4 }),
		wall: new THREE.MeshStandardMaterial({ color: '#f2618f', roughness: 0.8 }),
		candy: ph({
			color: '#d9226f',
			roughness: 0.12,
			metalness: 0.1,
			clearcoat: 1,
			clearcoatRoughness: 0.05
		}),
		/** The same gloss, coloured point by point. */
		candyMix: ph({
			vertexColors: true,
			roughness: 0.12,
			metalness: 0.1,
			clearcoat: 1,
			clearcoatRoughness: 0.05
		})
	};
}
const shade = (m, cast = true, rec = true) => {
	m.castShadow = cast;
	m.receiveShadow = rec;
	return m;
};
export const mesh = (g, m, cast, rec) => shade(new THREE.Mesh(g, m), cast, rec);
/** Colours a geometry by position; `fn` receives x, y, z normalised to 0..1. */
export function paint(g, fn) {
	g.computeBoundingBox();
	const b = g.boundingBox,
		p = g.attributes.position,
		c = new Float32Array(p.count * 3);
	const n = (v, a, z) => (z - a < 1e-6 ? 0.5 : (v - a) / (z - a));
	for (let i = 0; i < p.count; i++) {
		const k = fn(
			n(p.getX(i), b.min.x, b.max.x),
			n(p.getY(i), b.min.y, b.max.y),
			n(p.getZ(i), b.min.z, b.max.z)
		);
		c[i * 3] = k.r;
		c[i * 3 + 1] = k.g;
		c[i * 3 + 2] = k.b;
	}
	g.setAttribute('color', new THREE.BufferAttribute(c, 3));
	return g;
}
/* the hand-drawn signature gradient: raspberry - champagne - hot pink */
export const K = {
	wine: col(C.wine),
	rasp: col(C.rasp),
	hot: col(C.hot),
	pink: col(C.pink),
	blush: col(C.blush),
	champ: col(C.champ)
};
export const barbGrad = (y) =>
	y < 0.42
		? mixc(K.hot, K.blush, (y / 0.42) * 0.95)
		: y < 0.56
			? mixc(K.blush, K.champ, (y - 0.42) / 0.14)
			: y < 0.7
				? mixc(K.champ, K.blush, (y - 0.56) / 0.14)
				: mixc(K.blush, K.rasp, (y - 0.7) / 0.3);
export function rbox(w, h, d, r = 0.08, seg = 2) {
	return new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2.01, h / 2.01, d / 2.01));
}
export function tube(pts, r, m, closed = false, n) {
	const cv = new THREE.CatmullRomCurve3(pts, closed, 'centripetal');
	const sides = r > 0.06 ? 10 : 6;
	return mesh(new THREE.TubeGeometry(cv, n || Math.min(220, pts.length * 4), r, sides, closed), m);
}
/** A surface sampled from `fn(u, v)`. `closeV` smooths the seam of a closed loop. */
function grid(nu, nv, fn, flip, closeV) {
	// surface from (i/nu, j/nv)
	const pos = [],
		uv = [],
		idx = [];
	for (let i = 0; i <= nu; i++)
		for (let j = 0; j <= nv; j++) {
			const p = fn(i / nu, j / nv);
			pos.push(p.x, p.y, p.z);
			uv.push(i / nu, j / nv);
		}
	const w = nv + 1;
	for (let i = 0; i < nu; i++)
		for (let j = 0; j < nv; j++) {
			const a = i * w + j,
				b = a + 1,
				c = a + w,
				d = c + 1;
			flip ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
	g.setIndex(idx);
	g.computeVertexNormals();
	if (closeV) {
		const n = g.attributes.normal;
		for (let i = 0; i <= nu; i++) {
			const a = i * w,
				b = a + nv;
			const x = n.getX(a) + n.getX(b),
				y = n.getY(a) + n.getY(b),
				z = n.getZ(a) + n.getZ(b),
				l = Math.hypot(x, y, z) || 1;
			n.setXYZ(a, x / l, y / l, z / l);
			n.setXYZ(b, x / l, y / l, z / l);
		}
	}
	return g;
}
/* puffy cushion from any star-shaped outline */
function puff(outline, D, { n = 72, m = 14, pow = 2.4 } = {}) {
	return grid(
		m,
		n,
		(s, t) => {
			const o = outline(t),
				k = Math.sin((s * Math.PI) / 2);
			return V(o.x * k, o.y * k, D * Math.pow(Math.max(0, 1 - Math.pow(k, pow)), 0.5));
		},
		true,
		true
	);
}
/** One instanced mesh for any number of pearls of radius `r`. */
export function pearls(M, pts, r) {
	const im = new THREE.InstancedMesh(
			M.pearlShape[r > 0.11 ? 'large' : 'small'],
			M.pearl,
			pts.length
		),
		o = new THREE.Object3D();
	pts.forEach((p, i) => {
		o.position.copy(p);
		o.scale.setScalar(r);
		o.updateMatrix();
		im.setMatrixAt(i, o.matrix);
	});
	return shade(im);
}
/** Pearls strung evenly along a curve. */
export function pearlLine(M, pts, r, closed = false, gap = 1.98) {
	const cv = new THREE.CatmullRomCurve3(pts, closed, 'centripetal'),
		L = cv.getLength(),
		n = Math.max(2, Math.round(L / (r * gap))),
		out = [];
	for (let i = 0; i < n + (closed ? 0 : 1); i++) out.push(cv.getPointAt(Math.min(1, i / n)));
	return pearls(M, out, r);
}

/* ---------- bow ---------- */
const loopProfile = (u, k, peak) => {
	if (u < peak) {
		const t = u / peak;
		return {
			x: t * peak,
			h: k + (1 - k) * (1 - Math.pow(1 - Math.pow(t, 1.45), 1.55)),
			d: 0.42 + 0.58 * Math.sin((t * Math.PI) / 2)
		};
	}
	const a = (((u - peak) / (1 - peak)) * Math.PI) / 2;
	return {
		x: peak + (1 - peak) * Math.sin(a),
		h: Math.pow(Math.cos(a), 0.82),
		d: Math.pow(Math.cos(a), 0.9)
	};
};
function loop(
	M,
	sx,
	{
		W,
		H,
		D,
		k = 0.3,
		peak = 0.7,
		pleat = 0.12,
		x0 = 0,
		z0 = 0,
		grad = barbGrad,
		rim = 0.05,
		droop = 0,
		res = 1,
		on
	}
) {
	const G = new THREE.Group(),
		pos = (u, v) => {
			const q = loopProfile(u, k, peak),
				cs = Math.cos(v),
				sn = Math.sin(v),
				y = q.h * Math.sign(cs) * Math.pow(Math.abs(cs), 0.92);
			const f =
				1 +
				pleat * Math.pow(1 - u, 1.3) * Math.cos((y / q.h) * Math.PI * 3.0 || 0) * (sn > 0 ? 1 : 0);
			const px = x0 + q.x * W,
				yy = y * H - droop * q.x * q.x;
			return V(sx * px, yy, (on ? on(px, yy) : z0) + q.d * D * (on && sn < 0 ? 0.2 : 1) * sn * f);
		};
	const g = grid(
		Math.round(56 * res),
		Math.round(48 * res),
		(u, t) => pos(u, t * Math.PI * 2),
		sx > 0,
		true
	);
	paint(g, (x, y) => grad(y));
	G.add(mesh(g, M.satin));
	if (rim) {
		const pts = [];
		const N = 40;
		for (let i = 0; i <= N; i++) pts.push(pos(i / N, 0));
		for (let i = N - 1; i >= 0; i--) pts.push(pos(i / N, Math.PI));
		G.add(tube(pts, rim, M.gold, false, Math.round(160 * res)));
	}
	return G;
}
const champGrad = (y) => mixc(K.champ, K.hot, Math.pow(Math.abs(y - 0.52) * 2, 1.7) * 0.72);
const deepGrad = (y) => mixc(K.blush, K.rasp, Math.pow(Math.abs(y - 0.5) * 2, 1.1) * 0.8 + 0.25);
function tail(M, sx, s = 1) {
	const o = [
		[0.02, -0.05],
		[0.35, -0.1],
		[0.85, -0.28],
		[1.3, -0.62],
		[1.62, -1.12],
		[1.2, -1.02],
		[1.02, -1.5],
		[0.8, -1.02],
		[0.5, -0.66],
		[0.16, -0.42]
	];
	const cv = new THREE.CatmullRomCurve3(
		o.map((p) => V(p[0] * sx * s, p[1] * s)),
		true,
		'centripetal',
		0.5
	);
	const cx = 0.75 * sx * s,
		cy = -0.6 * s;
	const sh = new THREE.Shape(cv.getPoints(44).map((p) => new THREE.Vector2(p.x, p.y)));
	const g = new THREE.ExtrudeGeometry(sh, {
		depth: 0.05 * s,
		bevelEnabled: true,
		bevelThickness: 0.09 * s,
		bevelSize: 0.05 * s,
		bevelSegments: 3,
		curveSegments: 8
	});
	paint(g, (x, y) => barbGrad(1 - y * 0.98));
	const G = new THREE.Group();
	G.add(mesh(g, M.satin));
	G.add(
		tube(
			cv
				.getPoints(60)
				.slice(0, -1)
				.map((p) => V(p.x, p.y, 0.09 * s)),
			0.035 * s,
			M.gold,
			true,
			150
		)
	);
	G.position.z = -0.12 * s;
	G.rotation.y = -0.16 * sx;
	return G;
}
const surf =
	({ W, H, D, k, peak, x0, droop = 0 }) =>
	(x, y) => {
		const t = Math.max(0, Math.min(0.985, (x - x0) / W)),
			u = t < peak ? t : peak + (Math.asin((t - peak) / (1 - peak)) / (Math.PI / 2)) * (1 - peak),
			q = loopProfile(u, k, peak),
			r = (y + droop * t * t) / (q.h * H);
		return q.d * D * Math.sqrt(Math.max(0.02, 1 - r * r));
	};
export function bigBow(M, { W = 7, H = 2.3, D = 1.1 } = {}) {
	const G = new THREE.Group();
	for (const s of [1, -1]) {
		G.add(loop(M, s, { W, H, D, k: 0.36, peak: 0.74, x0: 0.5, rim: 0.075, pleat: 0.16 }));
		const a = surf({ W, H, D, k: 0.36, peak: 0.74, x0: 0.5 }),
			o1 = { W: W * 0.88, H: H * 0.44, D: D * 0.3, k: 0.14, peak: 0.76, x0: 0.8 },
			b = surf(o1),
			ab = (x, y) => a(x, y) + 0.02,
			ac = (x, y) => a(x, y) + b(x, y) * 0.92;
		G.add(loop(M, s, { ...o1, on: ab, rim: 0.06, pleat: 0.03, grad: champGrad, res: 0.75 }));
		G.add(
			loop(M, s, {
				W: W * 0.54,
				H: H * 0.2,
				D: D * 0.2,
				k: 0.12,
				peak: 0.74,
				x0: W * 0.33,
				on: ac,
				rim: 0.05,
				pleat: 0,
				grad: deepGrad,
				res: 0.6
			})
		);
	}
	const kg = grid(
		28,
		40,
		(u, t) => {
			const a = t * Math.PI * 2,
				y = (u - 0.5) * 2,
				w = 1.02 + 0.1 * y * y,
				b = 1.0;
			return V(
				w * Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.55),
				y * H * 0.5 * (1 - 0.05 * Math.cos(a) * Math.cos(a)),
				b * Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.6) * (1 + 0.06 * y * y) +
					0.42
			);
		},
		false,
		true
	);
	paint(kg, (x, y) => barbGrad(y));
	G.add(mesh(kg, M.satin));
	for (const y of [-1, 1]) {
		const pts = [];
		for (let i = 0; i < 40; i++) {
			const a = (i / 40) * Math.PI * 2;
			pts.push(
				V(
					1.12 * Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.55),
					y * H * 0.5 * (1 - 0.05 * Math.cos(a) ** 2),
					1.06 * Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.6) + 0.42
				)
			);
		}
		G.add(tube(pts, 0.085, M.gold, true, 120));
	}
	const letter = brandText(M, 'B', { size: H * 0.66, depth: 0.2 });
	letter.position.set(0, -0.02, 1.5);
	G.add(letter);
	return G;
}
/**
 * `chev` draws an arrow on the knot, 1 pointing right and -1 left. `medal` swaps the knot
 * for a dark button with a bold, bright arrow, which stays readable at the size of a phone.
 */
export function smallBow(M, { s = 1, tails = true, chev = 0, medal = false } = {}) {
	const G = new THREE.Group();
	for (const k of [1, -1]) {
		G.add(
			loop(M, k, {
				W: 1.05,
				H: 0.56,
				D: 0.3,
				k: 0.4,
				peak: 0.62,
				x0: 0.1,
				rim: 0.034,
				pleat: 0.2,
				droop: -0.12,
				res: 0.5
			})
		);
		G.add(
			loop(M, k, {
				W: 0.68,
				H: 0.27,
				D: 0.1,
				k: 0.24,
				peak: 0.66,
				x0: 0.28,
				on: surf({ W: 1.05, H: 0.56, D: 0.3, k: 0.4, peak: 0.62, x0: 0.1, droop: -0.12 }),
				rim: 0.028,
				pleat: 0,
				grad: champGrad,
				droop: -0.1,
				res: 0.36
			})
		);
		if (tails) G.add(tail(M, k, 0.86));
	}
	if (medal) {
		G.add(arrowMedal(M, chev));
		G.scale.setScalar(s);
		return G;
	}
	const kn = new THREE.SphereGeometry(0.31, 24, 16);
	kn.scale(1, 1.05, 0.95);
	paint(kn, (x, y) => barbGrad(y));
	const m = mesh(kn, M.satin);
	m.position.z = 0.2;
	G.add(m);
	const ring = mesh(new THREE.TorusGeometry(0.3, 0.038, 6, 32), M.gold);
	ring.position.z = 0.27;
	G.add(ring);
	if (chev) {
		const a = chev * 0.09;
		const p = tube(
			[V(-a, 0.15), V(a * 1.05, 0.012), V(a * 1.05, -0.012), V(-a, -0.15)],
			0.036,
			M.gold,
			false,
			24
		);
		p.position.z = 0.53;
		G.add(p);
	}
	G.scale.setScalar(s);
	return G;
}
/** The button in the middle of a bow that works as an arrow. */
function arrowMedal(M, chev) {
	const G = new THREE.Group();
	const button = new THREE.SphereGeometry(0.46, 36, 20);
	button.scale(1, 1, 0.42);
	paint(button, (x, y) => mixc(K.wine, K.rasp, y));
	const face = mesh(button, M.candyMix);
	face.position.z = 0.32;
	const ring = mesh(new THREE.TorusGeometry(0.46, 0.055, 10, 48), M.gold);
	ring.position.z = 0.34;
	G.add(face, ring);

	const r = 0.062;
	const tip = V(chev * 0.13, 0, 0.55);
	for (const k of [1, -1]) {
		const end = V(-chev * 0.09, k * 0.22, 0.51);
		const arm = mesh(new THREE.CapsuleGeometry(r, tip.distanceTo(end), 6, 12), M.glow, false);
		arm.position.copy(tip).lerp(end, 0.5);
		arm.quaternion.setFromUnitVectors(V(0, 1), end.clone().sub(tip).normalize());
		G.add(arm);
	}
	return G;
}
/* the bow from the real pearl set */
export function pearlBow(M, s = 1, r = 0.09) {
	const G = new THREE.Group();
	for (const k of [1, -1]) {
		G.add(
			pearlLine(
				M,
				[
					V(k * 0.12, 0.02),
					V(k * 0.5, 0.3),
					V(k * 0.92, 0.3),
					V(k * 1.0, 0.05),
					V(k * 0.78, -0.12),
					V(k * 0.4, -0.1)
				],
				r,
				true
			)
		);
		const e = V(k * 0.62, -1.75, 0.05);
		G.add(
			pearlLine(
				M,
				[V(k * 0.08, -0.18, 0.04), V(k * 0.2, -0.7, 0.05), V(k * 0.42, -1.25, 0.05), e],
				r * 0.92
			)
		);
		const b = mesh(new THREE.SphereGeometry(r * 0.95, 10, 7), M.gold);
		b.position.set(e.x + k * 0.05, e.y - r * 2, 0.05);
		G.add(b);
		const b2 = mesh(new THREE.OctahedronGeometry(r * 0.8, 0), M.candy);
		b2.position.set(e.x + k * 0.07, e.y - r * 3.7, 0.05);
		G.add(b2);
	}
	const c = mesh(rbox(0.24, 0.24, 0.2, 0.06), M.gold);
	c.position.z = 0.04;
	G.add(c);
	G.scale.setScalar(s);
	return G;
}

/* ---------- text ---------- */
function cleanShapes(face, str, size, cs = 4) {
	const dd = (p) => {
		const o = [];
		for (const q of p) {
			const l = o[o.length - 1];
			if (!l || l.distanceTo(q) > size * 2e-3) o.push(q);
		}
		while (o.length > 1 && o[0].distanceTo(o[o.length - 1]) <= size * 2e-3) o.pop();
		return o;
	};
	const area = (p) => Math.abs(THREE.ShapeUtils.area(p));
	const out = [];
	for (const sh of face.generateShapes(str, size)) {
		const e = sh.extractPoints(cs),
			c = dd(e.shape);
		if (c.length < 3 || area(c) < size * size * 1e-4) continue;
		const n = new THREE.Shape(c);
		e.holes
			.map(dd)
			.filter((h) => h.length > 2 && area(h) > size * size * 1e-4)
			.forEach((h) => n.holes.push(new THREE.Path(h)));
		out.push(n);
	}
	return out;
}
const ARABIC = /[\u0600-\u06FF]/;
const RIGHT_TO_LEFT = /[\u0590-\u06FF\uFE70-\uFEFC]/;
const LTR_RUN = /([A-Za-z0-9](?:[A-Za-z0-9 .,'&-]*[A-Za-z0-9])?)/;
const MIRROR = { '(': ')', ')': '(', '[': ']', ']': '[' };
/** The font lays glyphs out left to right, so Hebrew and Arabic are handed over already reversed. */
function visualOrder(text) {
	if (!RIGHT_TO_LEFT.test(text)) return text;
	return text
		.split(LTR_RUN)
		.reverse()
		.map((run, i) =>
			i % 2
				? run
				: [...run]
						.reverse()
						.map((ch) => MIRROR[ch] || ch)
						.join('')
		)
		.join('');
}
/** Category names come from the CMS; a character the font lacks would throw while laying out. */
const printable = (face, text) =>
	[...text.replace(/\s+/g, ' ').trim()].filter((ch) => face.data.glyphs[ch]).join('');

/** MakabiYG with the Arabic letters it lacks, once `lettersFor` has fetched them. */
let arabic = null;
/** Resolves when `text` can be written; only the first Arabic text has anything to wait for. */
export async function lettersFor(text) {
	if (arabic || !ARABIC.test(text)) return;
	const { default: letters } = await import('./arabic.json');
	arabic = new Font({ ...fontData, glyphs: { ...fontData.glyphs, ...letters.glyphs } });
}

/** Raised lettering, in MakabiYG unless given another `face`, made smaller when it does not fit `maxW` and `maxH`. */
export function text3d(
	M,
	str,
	{ face = arabic ?? font, size = 1, depth = 0.16, mat, maxW = Infinity, maxH = Infinity, bevel = 0.028 } = {}
) {
	const line = visualOrder(printable(face, joined(str)));
	const g = new THREE.ExtrudeGeometry(cleanShapes(face, line, size), {
		depth,
		bevelEnabled: true,
		bevelThickness: bevel * size * 1.3,
		bevelSize: bevel * size,
		bevelSegments: 2
	});
	g.computeBoundingBox();
	const b = g.boundingBox;
	const m = mesh(g, mat || M.goldText);
	if (b.isEmpty()) return m;
	g.translate(-(b.min.x + b.max.x) / 2, -(b.min.y + b.max.y) / 2, 0);
	m.scale.setScalar(Math.min(1, maxW / (b.max.x - b.min.x), maxH / (b.max.y - b.min.y)));
	return m;
}

/** The shop's name or initial in its swash capitals; a dark edge lifts the gold off light backgrounds. */
export function brandText(M, str, { size = 1, depth = 0.16 } = {}) {
	const G = new THREE.Group();
	const letters = text3d(M, str, { face: monogram, size, depth });
	letters.position.z = 0.02;
	const edge = text3d(M, str, { face: monogram, size, depth: 0.02, bevel: 0.052, mat: M.candy });
	G.add(edge, letters);
	return G;
}

/* ---------- crown ---------- */
/** An open crown with pearl tips; `n` is the number of points. */
export function crown(M, { R = 1, h = 1.25, n = 8 } = {}) {
	const G = new THREE.Group();
	const top = (a) => {
		const q = ((a / (Math.PI * 2)) * n + 0.5) % 1,
			t = 1 - Math.abs(2 * q - 1);
		return h * (0.36 + 0.64 * Math.pow(1 - t, 1.12));
	};
	const rad = (y) => R * (1 + 0.26 * Math.pow(y / h, 1.25));
	const at = (a, y) => V(Math.sin(a) * rad(y), y, Math.cos(a) * rad(y));
	const g = grid(n * 12, 8, (t, v) => at(t * Math.PI * 2, top(t * Math.PI * 2) * v), false);
	paint(g, (x, y) => barbGrad(0.12 + y * 0.8));
	G.add(mesh(g, M.satinBoth));
	const e = [];
	for (let i = 0; i < n * 12; i++) {
		const a = (i / (n * 12)) * Math.PI * 2;
		e.push(at(a, top(a)));
	}
	G.add(tube(e, R * 0.036, M.gold, true, n * 18));
	const tips = [];
	for (let i = 0; i < n; i++) {
		let best = 0,
			bt = -1;
		for (let k = 0; k < 24; k++) {
			const a = ((i + k / 24) / n) * Math.PI * 2;
			if (top(a) > bt) {
				bt = top(a);
				best = a;
			}
		}
		const p = at(best, bt);
		p.y += R * 0.1;
		tips.push(p);
	}
	G.add(pearls(M, tips, R * 0.125));
	for (const y of [0.0, 0.17]) {
		const t = mesh(new THREE.TorusGeometry(rad(y * h) * 1.02, R * 0.05, 8, 56), M.gold);
		t.rotation.x = Math.PI / 2;
		t.position.y = y * h;
		G.add(t);
	}
	const band = [];
	for (let i = 0; i < n * 4; i++) {
		const a = (i / (n * 4)) * Math.PI * 2;
		band.push(at(a, h * 0.085).multiply(new THREE.Vector3(1.03, 1, 1.03)));
	}
	G.add(pearls(M, band, R * 0.05));
	for (let i = 0; i < n; i++) {
		const a = (i / n) * Math.PI * 2;
		const q = heart(R * 0.12, M.candy);
		const p = at(a + Math.PI / n, h * 0.3);
		q.position.copy(p).multiply(new THREE.Vector3(1.03, 1, 1.03));
		q.rotation.y = a + Math.PI / n;
		G.add(q);
	}
	return G;
}
function heartOutline(s) {
	return (t) => {
		const a = t * Math.PI * 2;
		return {
			x: s * Math.pow(Math.sin(a), 3) * 1.0,
			y:
				(s * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) /
					16 +
				s * 0.12
		};
	};
}
/** A puffed heart, front half only: it always sits on a surface or faces the viewer. */
export function heart(s, material, { n = 28, m = 6 } = {}) {
	return mesh(puff(heartOutline(s), s * 0.5, { n, m, pow: 2.1 }), material);
}

/* ---------- signs ---------- */
/** A dark sign whose lettering can be replaced: `userData.write(text)`. */
export function nameplate(M, { width, height, text: size, maxText }) {
	const sign = new THREE.Group();
	sign.add(plaque(M, width, height, 0.3, (t) => mixc(K.wine, K.rasp, t)));
	let lettering;
	sign.userData.write = (text) => {
		if (lettering) {
			sign.remove(lettering);
			lettering.geometry.dispose();
		}
		lettering = text3d(M, text, { size, depth: 0.09, maxW: maxText, maxH: height * 0.68 });
		lettering.position.z = 0.32;
		sign.add(lettering);
	};
	return sign;
}

/* ---------- photos ---------- */
/** Loads each photo once. `get` resolves to null when a photo cannot be loaded. */
export function photoAlbum() {
	const loader = new THREE.TextureLoader().setCrossOrigin('anonymous');
	const album = new Map();
	return {
		get(url) {
			if (!url) return Promise.resolve(null);
			if (!album.has(url)) {
				const loading = loader.loadAsync(url).then(
					(texture) => {
						texture.colorSpace = THREE.SRGBColorSpace;
						texture.anisotropy = 8;
						return texture;
					},
					() => null
				);
				album.set(url, loading);
			}
			return album.get(url);
		},
		dispose() {
			for (const loading of album.values()) loading.then((texture) => texture?.dispose());
		}
	};
}
/** A muted, looping video as a texture, once it plays. Resolves to null when it cannot. */
export async function playVideo(url) {
	const video = Object.assign(document.createElement('video'), {
		crossOrigin: 'anonymous',
		muted: true,
		loop: true,
		playsInline: true,
		src: url
	});
	try {
		await video.play();
	} catch {
		return null;
	}
	const texture = new THREE.VideoTexture(video);
	texture.colorSpace = THREE.SRGBColorSpace;
	return texture;
}
export function stopVideo(texture) {
	texture.image.pause();
	texture.image.removeAttribute('src');
	texture.image.load();
	texture.dispose();
}
/**
 * A flat picture in any shape. `userData.show(texture)` crops the photo to fill it,
 * like `object-fit: cover`; without a photo nothing is drawn.
 */
export function picture(shape, width, height) {
	const pane = mesh(
		new THREE.ShapeGeometry(shape, 14),
		new THREE.MeshBasicMaterial({ toneMapped: false }),
		false,
		false
	);
	const { position, uv } = pane.geometry.attributes;
	// Not `pane.visible`: the stage switches that on for a moment while it warms up.
	pane.material.visible = false;
	pane.userData.show = (texture) => {
		pane.material.visible = Boolean(texture);
		if (!texture || pane.material.map === texture) return;
		const { videoWidth, videoHeight, width: w, height: h } = texture.image;
		const photo = (videoWidth || w) / (videoHeight || h);
		const sx = Math.min(1, width / height / photo) / width;
		const sy = Math.min(1, (photo * height) / width) / height;
		for (let i = 0; i < position.count; i++) {
			uv.setXY(i, position.getX(i) * sx + 0.5, position.getY(i) * sy + 0.5);
		}
		uv.needsUpdate = true;
		if (!pane.material.map) pane.material.needsUpdate = true;
		pane.material.map = texture;
	};
	return pane;
}

/** A lantern on a string of pearls; it hangs from its own origin upwards by `len`. */
export function lantern(M, { s = 1, len = 2 } = {}) {
	const G = new THREE.Group();
	const ring = (top, bottom, h, material, y) => {
		const g = new THREE.CylinderGeometry(top, bottom, h, 6);
		if (material === M.satin) paint(g, (x, t) => barbGrad(0.2 + t * 0.75));
		const part = mesh(g, material);
		part.position.y = y;
		G.add(part);
	};
	ring(0.5, 0.42, 0.95, M.glow, -0.55);
	ring(0.12, 0.78, 0.55, M.satin, 0.22);
	ring(0.6, 0.62, 0.09, M.gold, -0.04);
	ring(0.5, 0.42, 0.12, M.gold, -1.06);
	ring(0.3, 0.12, 0.14, M.gold, -1.18);
	for (let i = 0; i < 6; i++) {
		const a = (i / 6) * Math.PI * 2;
		const rod = (r1, y1, r2, y2) =>
			tube(
				[V(Math.sin(a) * r1, y1, Math.cos(a) * r1), V(Math.sin(a) * r2, y2, Math.cos(a) * r2)],
				0.032,
				M.gold,
				false,
				1
			);
		G.add(rod(0.51, -0.08, 0.43, -1.02), rod(0.77, -0.05, 0.14, 0.5));
	}
	const loop = mesh(new THREE.TorusGeometry(0.12, 0.03, 6, 16), M.gold);
	loop.position.y = 0.6;
	const tip = pearls(M, [V(0, -1.36, 0)], 0.13);
	const chain = [];
	for (let y = 0.78; y < len / s; y += 0.15) chain.push(V(0, y, 0));
	G.add(loop, tip, pearls(M, chain, 0.07));
	G.scale.setScalar(s);
	return G;
}

/* ---------- architecture ---------- */
/** Striped canopy with scalloped edge: `wt`/`wb` are the top and bottom widths. */
/** The cloth of an awning; `t` goes from side to side and `v` from the wall down to the edge. */
const roof =
	({ wt, wb, yt, yb, zt, zb }) =>
	(t, v) => {
		const w = wt + (wb - wt) * v;
		return V((t - 0.5) * w, yt + (yb - yt) * v + 0.22 * Math.sin(v * Math.PI), zt + (zb - zt) * v);
	};
export function awning(
	M,
	{
		n = 13,
		wt = 11,
		wb = 17.6,
		yt = 8,
		yb = 6.3,
		zt = 0.7,
		zb = 2.5,
		drop = 1.15,
		pearl = true
	} = {}
) {
	const G = new THREE.Group();
	const P = roof({ wt, wb, yt, yb, zt, zb });
	const a = (y) => mixc(K.rasp, K.hot, y * 1.2),
		b = (y) => mixc(K.blush, K.champ, 1 - Math.abs(y - 0.5) * 1.4);
	for (let i = 0; i < n; i++) {
		const g = grid(
			10,
			14,
			(s, v) => {
				const p = P((i + s) / n, v),
					k = 0.17 * Math.sin(s * Math.PI);
				p.y += k * 0.75;
				p.z += k * 0.6;
				return p;
			},
			true
		);
		paint(g, (x, y) => (i % 2 ? b : a)(y));
		G.add(mesh(g, M.satin));
		const w = wb / n,
			x = (i + 0.5 - n / 2) * w;
		const o = [];
		const hw = w * 0.475,
			top = 0,
			sd = -drop + hw * 1.0;
		const N = 20;
		for (let k = 0; k <= N; k++) {
			const an = Math.PI * (k / N);
			o.push(new THREE.Vector2(Math.cos(an) * -hw, sd - Math.sin(an) * hw * 1.0));
		}
		const shp = new THREE.Shape([new THREE.Vector2(-hw, top), ...o, new THREE.Vector2(hw, top)]);
		const e = new THREE.ExtrudeGeometry(shp, {
			depth: 0.03,
			bevelEnabled: true,
			bevelThickness: 0.11,
			bevelSize: 0.02,
			bevelSegments: 3
		});
		paint(e, (x, y) =>
			i % 2 ? mixc(K.hot, K.champ, y * 1.5) : mixc(K.rasp, K.blush, 0.15 + y * 0.75)
		);
		const m = mesh(e, M.satin);
		m.position.set(x, yb - 0.05, zb - 0.02);
		G.add(m);
		const u = [
			V(-hw, top),
			V(-hw, sd * 0.5),
			...o.map((p) => V(p.x, p.y)),
			V(hw, sd * 0.5),
			V(hw, top)
		].map((p) => V(p.x + x, p.y + yb - 0.05, zb + 0.12));
		G.add(tube(u, 0.042, M.gold, false, 60));
		if (pearl) {
			const q = mesh(new THREE.SphereGeometry(0.1, 12, 9), M.pearl);
			q.position.set(x, yb - 0.05 - drop - 0.13, zb + 0.08);
			G.add(q);
		}
	}
	for (let i = 0; i <= n; i++) {
		const pts = [];
		for (let k = 0; k <= 8; k++) {
			const p = P(i / n, k / 8);
			p.y += 0.03;
			pts.push(p);
		}
		G.add(tube(pts, 0.05, M.gold, false, 30));
	}
	const bar = mesh(rbox(wb + 0.3, 0.22, 0.3, 0.1), M.gold);
	bar.position.set(0, yb + 0.03, zb + 0.05);
	G.add(bar);
	return G;
}
/**
 * A train of pearl strings that comes out from under the knot of a `bigBow`, lies on the
 * awning below it and hangs over the edge. It is built around the bow's own origin.
 *
 * Each of `strands` is `[out, drop]`: how far from the middle it ends, and how far below
 * the edge of the awning (above it, when negative). All of them are made on both sides.
 * They fan out and then hang straight down; the larger `flare`, the sooner they do.
 */
export function pearlTrain(M, { bow, z, awning: cloth, strands, r = 0.075, flare = 1.6 }) {
	const G = new THREE.Group();
	const { n, wt, wb, yb, zb } = cloth;
	const P = roof(cloth);
	const top = bow.y - bow.H / 2 + 0.12;
	/** Where the cloth is at height `y`. */
	const vAt = (y) => {
		let low = 0,
			high = 1;
		for (let i = 0; i < 16; i++) {
			const v = (low + high) / 2;
			if (P(0.5, v).y > y) low = v;
			else high = v;
		}
		return low;
	};
	/** In front of the gold bar and the scallops, on the cloth, or falling free behind the knot. */
	const depth = (x, y) => {
		if (y < yb + 0.2) return zb + 0.21 + r;
		const v = vAt(y);
		const stripe = (x / (wt + (wb - wt) * v) + 0.5) * n;
		const puff = 0.3 * Math.sin((stripe - Math.floor(stripe)) * Math.PI);
		return Math.max(z - 0.1, P(0.5, v).z + puff + r * 1.4);
	};
	const drops = [];
	for (const side of [1, -1])
		for (const [out, drop] of strands) {
			const from = Math.min(0.75, out * 0.25);
			const fall = top - (yb - drop);
			const path = [];
			for (let i = 0; i <= 16; i++) {
				const t = i / 16;
				const x = from + ((out - from) * Math.tanh(t * flare)) / Math.tanh(flare);
				const y = top - fall * t;
				path.push(V(x * side, y - bow.y, depth(x, y)));
			}
			G.add(pearlLine(M, path, r));

			const end = path[path.length - 1];
			const bead = mesh(new THREE.SphereGeometry(r * 0.85, 10, 7), M.gold);
			bead.position.set(end.x, end.y - r * 1.7, end.z);
			G.add(bead);
			drops.push(V(end.x, end.y - r * 4.1, end.z + r * 0.5));
		}
	G.add(pearls(M, drops, r * 1.75));
	return G;
}
/** Brick wall as one instanced mesh, with an optional opening for the doorway. */
export function bricks(M, { w = 24, h = 16, y0 = -1, bw = 1.5, bh = 0.78, gap = 0.12, hole } = {}) {
	const L = [];
	const rows = Math.ceil(h / bh),
		cols = Math.ceil(w / bw) + 1;
	const pal = ['#ff8bab', '#ff7ca3', '#fb719f', '#f884a6', '#ff9a9c', '#f590b8', '#ee74ab'].map(
		col
	);
	let seed = 7;
	const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
	for (let r = 0; r < rows; r++)
		for (let c = 0; c < cols; c++) {
			const x = -w / 2 + (c + (r % 2 ? 0.5 : 0)) * bw,
				y = y0 + (r + 0.5) * bh;
			const k = pal[Math.floor(rnd() * pal.length)];
			let xx = x,
				sx = 1;
			const e = hole ? hole.x - 0.25 : 0;
			if (hole && y - bh / 2 < hole.y && Math.abs(x) - bw / 2 < e) {
				const lf = Math.max(Math.abs(x) - bw / 2, e),
					rt = Math.abs(x) + bw / 2;
				if (rt - lf < 0.3) continue;
				sx = (rt - lf) / bw;
				xx = (Math.sign(x) * (lf + rt)) / 2;
			}
			L.push([xx, y, k, rnd(), sx]);
		}
	const im = new THREE.InstancedMesh(rbox(bw - gap, bh - gap, 0.42, 0.15, 1), M.brick, L.length),
		o = new THREE.Object3D();
	L.forEach(([x, y, k, q, sx], i) => {
		o.position.set(x, y, -0.22 + q * 0.07);
		o.scale.x = sx;
		o.updateMatrix();
		im.setMatrixAt(i, o.matrix);
		im.setColorAt(i, k);
	});
	im.receiveShadow = true;
	const G = new THREE.Group();
	G.add(im);
	if (hole) {
		const s = new THREE.Shape([
			new THREE.Vector2(-w / 2 - 2, y0 - 2),
			new THREE.Vector2(-hole.x, y0 - 2),
			new THREE.Vector2(-hole.x, hole.y),
			new THREE.Vector2(hole.x, hole.y),
			new THREE.Vector2(hole.x, y0 - 2),
			new THREE.Vector2(w / 2 + 2, y0 - 2),
			new THREE.Vector2(w / 2 + 2, y0 + h + 2),
			new THREE.Vector2(-w / 2 - 2, y0 + h + 2)
		]);
		const p = mesh(new THREE.ShapeGeometry(s), M.wall, false, true);
		p.position.z = -0.24;
		G.add(p);
	} else {
		const p = mesh(new THREE.PlaneGeometry(w + 4, h + 4), M.wall, false, true);
		p.position.set(0, y0 + h / 2, -0.24);
		G.add(p);
	}
	return G;
}
/** Box with rounded edges and enough rows down its height to carry a gradient. */
function sbox(w, h, d, r = 0.1) {
	const k = 3,
		N = [k * 2 + 2, k * 2 + 22, k * 2 + 2],
		H = [w / 2, h / 2, d / 2];
	r = Math.min(r, ...H.map((x) => x * 0.98));
	const g = new THREE.BoxGeometry(2, 2, 2, ...N),
		p = g.attributes.position,
		n = g.attributes.normal;
	const f = (q, a) => {
		const i = ((q + 1) / 2) * N[a],
			m = N[a],
			hf = H[a];
		if (i <= k) return -hf + (r * i) / k;
		if (i >= m - k) return hf - (r * (m - i)) / k;
		return -hf + r + ((2 * hf - 2 * r) * (i - k)) / (m - 2 * k);
	};
	const v = [0, 0, 0];
	for (let i = 0; i < p.count; i++) {
		const q = [f(p.getX(i), 0), f(p.getY(i), 1), f(p.getZ(i), 2)];
		const c = q.map((x, a) => Math.max(-(H[a] - r), Math.min(H[a] - r, x)));
		const e = q.map((x, a) => x - c[a]),
			l = Math.hypot(...e) || 1;
		p.setXYZ(i, c[0] + (e[0] / l) * r, c[1] + (e[1] / l) * r, c[2] + (e[2] / l) * r);
		n.setXYZ(i, e[0] / l, e[1] / l, e[2] / l);
	}
	return g;
}
export function gradBox(M, w, h, d, r, f = barbGrad) {
	const g = sbox(w, h, d, r);
	paint(g, (x, y) => f(y));
	return mesh(g, M.satin);
}
export function goldFrame(M, w, h, r = 0.06, z = 0) {
	const o = new THREE.Group();
	for (const s of [1, -1]) {
		const a = mesh(rbox(w + r * 2, r * 2, r * 2.2, r), M.gold);
		a.position.set(0, (s * h) / 2, z);
		o.add(a);
		const b = mesh(rbox(r * 2, h + r * 2, r * 2.2, r), M.gold);
		b.position.set((s * w) / 2, 0, z);
		o.add(b);
	}
	return o;
}
/** Quilted satin panel with a pearl at every button. */
export function tuft(M, { w = 10, h = 7, s = 1.5, A = 0.3 } = {}) {
	const G = new THREE.Group();
	const f = (x, y) =>
		A *
		Math.pow(Math.abs(Math.sin((Math.PI * (x + y)) / s) * Math.sin((Math.PI * (x - y)) / s)), 0.55);
	const d = s / 16,
		nx = Math.ceil(w / d / 2) * 2,
		ny = Math.ceil(h / d / 2) * 2;
	w = nx * d;
	h = ny * d;
	const ps = [],
		ix = [];
	for (let i = 0; i <= nx; i++)
		for (let j = 0; j <= ny; j++) {
			const x = (i - nx / 2) * d,
				y = (j - ny / 2) * d;
			ps.push(x, y, f(x, y));
		}
	const W1 = ny + 1,
		near = (t) => Math.abs(t - Math.round(t));
	for (let i = 0; i < nx; i++)
		for (let j = 0; j < ny; j++) {
			const a = i * W1 + j,
				b = a + 1,
				c = a + W1,
				e = c + 1,
				cx = (i + 0.5 - nx / 2) * d,
				cy = (j + 0.5 - ny / 2) * d;
			if (near((cx - cy) / s) < near((cx + cy) / s)) ix.push(a, c, e, a, e, b);
			else ix.push(a, c, b, b, c, e);
		}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3));
	g.setIndex(ix);
	g.computeVertexNormals();
	const p = g.attributes.position,
		c = [];
	for (let i = 0; i < p.count; i++) {
		const q = p.getZ(i) / A,
			yy = p.getY(i) / h + 0.5,
			k = mixc(mixc(K.rasp, K.pink, Math.pow(q, 0.6)), K.champ, q * (0.25 + 0.4 * yy));
		c.push(k.r, k.g, k.b);
	}
	g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
	G.add(mesh(g, M.satin, false, true));
	const b = [];
	const st = s / 2;
	for (let i = -Math.ceil(w / s) - 1; i <= w / s + 1; i++)
		for (let j = -Math.ceil(h / s) - 1; j <= h / s + 1; j++)
			for (const o of [0, 1]) {
				const x = (i + o * 0.5) * s,
					y = (j + o * 0.5) * s;
				if (Math.abs(x) < w / 2 - 0.05 && Math.abs(y) < h / 2 - 0.05) b.push(V(x, y, 0.07));
			}
	G.add(pearls(M, b, 0.085));
	return G;
}
/** Round display stand. `userData.top` is the height of its top face. */
export function plinth(M, { R = 2, h = 0.9, tiers = 2, ring = true } = {}) {
	const G = new THREE.Group();
	let y = 0;
	for (let i = 0; i < tiers; i++) {
		const r = R * (1 - i * 0.16),
			hh = h / tiers;
		const pr = [
			[0, 0],
			[r * 0.97, 0],
			[r, 0.05],
			[r * 0.955, hh * 0.5],
			[r, hh - 0.05],
			[r * 0.97, hh],
			[0, hh]
		].map((a) => new THREE.Vector2(...a));
		const g = new THREE.LatheGeometry(
			new THREE.SplineCurve(pr.slice(1, -1)).getPoints(14).concat([new THREE.Vector2(0, hh)]),
			96
		);
		paint(g, (x, yy) => (i === tiers - 1 && yy > 0.97 ? K.champ : mixc(K.rasp, K.blush, yy * 0.8)));
		const m = mesh(g, M.satin);
		m.position.y = y;
		G.add(m);
		for (const q of [0.03, hh - 0.03]) {
			const t = mesh(new THREE.TorusGeometry(r, 0.045, 6, 72), M.gold);
			t.rotation.x = Math.PI / 2;
			t.position.y = y + q;
			G.add(t);
		}
		if (ring) {
			const b = [];
			const N = Math.round((r * 2 * Math.PI) / 0.24);
			for (let k = 0; k < N; k++) {
				const a = (k / N) * Math.PI * 2;
				b.push(V(Math.cos(a) * r * 0.975, y + hh / 2, Math.sin(a) * r * 0.975));
			}
			G.add(pearls(M, b, 0.07));
		}
		y += hh;
	}
	G.userData.top = y;
	return G;
}
/** Pill-shaped sign with a gold rim; add the lettering in front of it. */
export function plaque(M, w, h, d = 0.28, g = barbGrad) {
	const G = new THREE.Group();
	const r = h / 2;
	const o = [];
	const N = 24;
	for (let i = 0; i <= N; i++) {
		const a = -Math.PI / 2 + (Math.PI * i) / N;
		o.push(new THREE.Vector2(w / 2 - r + Math.cos(a) * r, Math.sin(a) * r));
	}
	for (let i = 0; i <= N; i++) {
		const a = Math.PI / 2 + (Math.PI * i) / N;
		o.push(new THREE.Vector2(-w / 2 + r + Math.cos(a) * r, Math.sin(a) * r));
	}
	const e = new THREE.ExtrudeGeometry(new THREE.Shape(o), {
		depth: d * 0.3,
		bevelEnabled: true,
		bevelThickness: d * 0.7,
		bevelSize: 0.09,
		bevelSegments: 5
	});
	paint(e, (x, y) => g(y));
	G.add(mesh(e, M.satin));
	G.add(
		tube(
			o.slice(0, -1).map((p) => V(p.x * 1.025, p.y * 1.08, d * 0.42)),
			0.055,
			M.gold,
			true,
			220
		)
	);
	return G;
}
function blossom(M, s = 0.3, hex = '#ffd9e4') {
	const G = new THREE.Group();
	const f = (t) => {
		const a = t * Math.PI * 2,
			k = 1 - 0.12 * Math.pow(Math.abs(Math.sin(a / 2 - Math.PI / 4)), 30);
		return { x: 0.42 * Math.cos(a) * k, y: 0.5 + 0.5 * Math.sin(a) * k };
	};
	for (let i = 0; i < 5; i++) {
		const g = puff(
			(t) => {
				const o = f(t);
				return { x: o.x, y: o.y - 0.5 };
			},
			0.17,
			{ n: 20, m: 4 }
		);
		paint(g, (x, y) => mixc(K.hot, col(hex), y * 1.35));
		const p = mesh(g, M.satinBoth);
		const h = new THREE.Group();
		p.position.y = 0.52;
		p.rotation.x = -0.28;
		h.add(p);
		h.rotation.z = (i / 5) * Math.PI * 2;
		G.add(h);
	}
	const c = mesh(new THREE.SphereGeometry(0.17, 10, 7), M.gold);
	c.position.z = 0.12;
	G.add(c);
	G.scale.setScalar(s);
	return G;
}
/** A climbing branch of blossoms. */
export function sprig(M, { h = 3, dir = 1, n = 7 } = {}) {
	const G = new THREE.Group();
	const pts = [
		V(0, 0),
		V(dir * 0.12, h * 0.3, 0.1),
		V(-dir * 0.12, h * 0.6, 0.1),
		V(dir * 0.25, h, 0.15)
	];
	G.add(tube(pts, 0.05, M.gold, false, 40));
	const cv = new THREE.CatmullRomCurve3(pts);
	for (let i = 0; i < n; i++) {
		const t = 0.3 + (0.7 * i) / (n - 1),
			p = cv.getPoint(t),
			sd = i % 2 ? 1 : -1;
		const o = V(p.x + sd * (0.42 - 0.12 * t) * (i === n - 1 ? 0 : 1), p.y + 0.18, p.z + 0.12);
		G.add(tube([p, V((p.x + o.x) / 2, (p.y + o.y) / 2 + 0.02, o.z), o], 0.028, M.gold, false, 10));
		const b = blossom(M, 0.36 - 0.09 * t, i % 3 ? '#ffdfe8' : '#fff0d6');
		b.position.copy(o);
		b.rotation.set(-0.15, sd * 0.35, i);
		G.add(b);
		if (i % 2) {
			const q = mesh(new THREE.SphereGeometry(0.09, 10, 7), M.pearl);
			q.position.set(p.x - sd * 0.22, p.y + 0.1, p.z + 0.1);
			G.add(q);
		}
	}
	return G;
}
/**
 * Rebuilds a group whose parts never move against each other as one mesh per
 * material (and one per pearl shape). A facade drops from hundreds of draw calls
 * to a handful, which is what keeps phones smooth.
 */
export function bake(group) {
	group.updateMatrixWorld(true);
	const toGroup = group.matrixWorld.clone().invert();
	const solids = new Map();
	const strings = new Map();
	const untouched = [];
	const collect = (map, key, entry) => {
		if (!map.has(key)) map.set(key, []);
		map.get(key).push(entry);
	};
	group.traverse((part) => {
		if (!part.isMesh) return;
		const matrix = toGroup.clone().multiply(part.matrixWorld);
		if (!part.isInstancedMesh) {
			const key = `${part.material.uuid} ${part.castShadow} ${part.receiveShadow}`;
			collect(solids, key, { part, matrix });
		} else if (!part.instanceColor) {
			collect(strings, `${part.material.uuid} ${part.geometry.uuid}`, { part, matrix });
		} else {
			matrix.decompose(part.position, part.quaternion, part.scale);
			untouched.push(part);
		}
	});
	group.clear();
	for (const part of untouched) group.add(part);
	for (const parts of solids.values()) group.add(mergeSolids(parts));
	for (const parts of strings.values()) group.add(mergeStrings(parts));
	return group;
}
function mergeSolids(parts) {
	const { material, castShadow, receiveShadow } = parts[0].part;
	let vertices = 0;
	let corners = 0;
	for (const { part } of parts) {
		const { index, attributes } = part.geometry;
		vertices += attributes.position.count;
		corners += index ? index.count : attributes.position.count;
	}
	const position = new Float32Array(vertices * 3);
	const normal = new Float32Array(vertices * 3);
	const color = material.vertexColors ? new Float32Array(vertices * 3) : null;
	const index = new Uint32Array(corners);
	let v = 0;
	let c = 0;
	for (const { part, matrix } of parts) {
		const source = part.geometry;
		const count = source.attributes.position.count;
		source.applyMatrix4(matrix);
		position.set(source.attributes.position.array, v * 3);
		normal.set(source.attributes.normal.array, v * 3);
		color?.set(source.attributes.color.array, v * 3);
		const size = source.index ? source.index.count : count;
		const mirrored = matrix.determinant() < 0;
		for (let i = 0; i < size; i++) {
			// A mirrored part keeps its outside facing out by reversing each triangle.
			const from = mirrored ? i - (i % 3) + (2 - (i % 3)) : i;
			index[c + i] = v + (source.index ? source.index.getX(from) : from);
		}
		v += count;
		c += size;
		source.dispose();
	}
	const merged = new THREE.BufferGeometry();
	merged.setAttribute('position', new THREE.BufferAttribute(position, 3));
	merged.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
	if (color) merged.setAttribute('color', new THREE.BufferAttribute(color, 3));
	merged.setIndex(new THREE.BufferAttribute(index, 1));
	return mesh(merged, material, castShadow, receiveShadow);
}
function mergeStrings(parts) {
	const { geometry, material, castShadow, receiveShadow } = parts[0].part;
	const total = parts.reduce((sum, { part }) => sum + part.count, 0);
	const merged = new THREE.InstancedMesh(geometry, material, total);
	const place = new THREE.Matrix4();
	let at = 0;
	for (const { part, matrix } of parts) {
		for (let i = 0; i < part.count; i++) {
			part.getMatrixAt(i, place);
			merged.setMatrixAt(at++, place.premultiply(matrix));
		}
		part.dispose();
	}
	return shade(merged, castShadow, receiveShadow);
}
/** Frees every geometry, material and texture under `root`. */
export function disposeAll(root) {
	root.traverse((o) => {
		if (o.geometry) o.geometry.dispose();
		if (o.material) {
			[].concat(o.material).forEach((m) => {
				for (const k in m) {
					const v = m[k];
					if (v && v.isTexture) v.dispose();
				}
				m.dispose();
			});
		}
	});
}
