/**
 * The showroom of one category: an arched, pearl-lined frame on a turning stand shows
 * the current piece, its name is on the sign below, and smaller frames on both sides
 * show the pieces before and after it (or a pearl bow, when there are none).
 */
import * as THREE from 'three';
import {
	V,
	barbGrad,
	mesh,
	paint,
	tube,
	pearlLine,
	pearlBow,
	bigBow,
	smallBow,
	crown,
	awning,
	tuft,
	plinth,
	nameplate,
	lantern,
	picture,
	photoAlbum,
	playVideo,
	stopVideo,
	bake
} from './kit.js';
import { createStage, spring, breathe, START_TIME } from './stage.js';
import { CATEGORY } from './layouts.js';

/** Straight sides and a round top. `grow` moves the whole outline outwards. */
function arch(w, h, grow = 0) {
	const r = w / 2 + grow;
	const bottom = -h / 2 - grow;
	const shoulder = h / 2 - w / 2;
	const shape = new THREE.Shape();
	shape.moveTo(-r, bottom);
	shape.lineTo(r, bottom);
	shape.lineTo(r, shoulder);
	shape.absarc(0, shoulder, r, 0, Math.PI, false);
	shape.lineTo(-r, bottom);
	return shape;
}
const outline = (shape, n, z) =>
	shape
		.getSpacedPoints(n)
		.slice(0, -1)
		.map((p) => V(p.x, p.y, z));

/** An arched frame. `userData.show(texture)` fills it; `filler` is what an empty one shows. */
function archFrame(M, w, h, filler) {
	const frame = new THREE.Group();
	const fixed = new THREE.Group();
	const back = new THREE.ExtrudeGeometry(arch(w, h), {
		depth: 0.12,
		bevelEnabled: true,
		bevelThickness: 0.12,
		bevelSize: 0.26,
		bevelSegments: 3,
		curveSegments: 18
	});
	paint(back, (x, y) => barbGrad(y));
	const board = mesh(back, M.satin);
	board.position.z = -0.2;
	const lining = mesh(new THREE.ShapeGeometry(arch(w, h), 14), M.lining, false);
	lining.position.z = 0.05;
	fixed.add(
		board,
		lining,
		tube(outline(arch(w, h), 90, 0.09), 0.06, M.gold, true, 130),
		tube(outline(arch(w, h, 0.27), 90, 0), 0.065, M.gold, true, 130),
		pearlLine(M, outline(arch(w, h, 0.14), 90, 0.1), 0.062, true, 2.1)
	);
	const pane = picture(arch(w, h), w, h);
	pane.position.z = 0.07;
	frame.add(bake(fixed), pane);
	if (filler) {
		filler.position.set(0, 0.35, 0.2);
		frame.add(filler);
	}
	frame.userData.show = (texture) => {
		pane.userData.show(texture);
		if (filler) filler.visible = !texture;
	};
	return frame;
}

/**
 * @typedef {object} Piece
 * @property {string} name
 * @property {string} [photo]
 * @property {string} [video]     plays in the frame instead of the photo
 * @property {string} [previous]  photo of the piece before it
 * @property {string} [next]      photo of the piece after it
 */

/**
 * Resolves once the first image is drawn, or to null when WebGL is unavailable.
 *
 * @param {HTMLCanvasElement} canvas
 * @param {import('./stage.js').StageOptions & { tall?: boolean, piece?: Piece }} options
 */
export async function mountCategory(
	canvas,
	{ tall = false, piece = { name: '' }, ...options } = {}
) {
	const D = tall ? CATEGORY.tall : CATEGORY.wide;
	const springs = { turn: spring(0, 24, 8) };
	const album = photoAlbum();
	let frame, sides, writeSign;
	/** Puts the next piece in the frame, once the stand has turned its back. */
	let coming = null;
	let latest = 0;
	let playing = null;

	/** Loads the photos of a piece and returns the function that puts them up. */
	async function prepare({ name, photo, video, previous, next }) {
		const [current, ...around] = await Promise.all([photo, previous, next].map(album.get));
		return () => {
			endVideo();
			writeSign(name);
			frame.userData.show(current);
			sides.forEach((side, i) => side.userData.show(around[i]));
			if (video) startVideo(video);
		};
	}
	async function startVideo(url) {
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		const request = latest;
		const texture = await playVideo(url);
		if (!texture) return;
		if (request !== latest) return stopVideo(texture);
		playing = texture;
		frame.userData.show(texture);
		stage?.kick();
	}
	function endVideo() {
		if (playing) stopVideo(playing);
		playing = null;
	}

	let stage = null;
	stage = await createStage(
		canvas,
		async (root, M) => {
			M.lining = new THREE.MeshPhysicalMaterial({
				color: '#f57fa4',
				roughness: 0.4,
				sheen: 1,
				sheenColor: new THREE.Color('#ffe0ea')
			});

			const wall = tuft(M, D.wall);
			wall.position.set(0, D.wall.y, -4.5);
			const floor = mesh(
				new THREE.PlaneGeometry(80, 24),
				new THREE.MeshPhysicalMaterial({
					color: '#c91c62',
					roughness: 0.2,
					metalness: 0.35,
					clearcoat: 0.6,
					clearcoatRoughness: 0.12,
					envMapIntensity: 0.7
				})
			);
			floor.rotation.x = -Math.PI / 2;
			floor.position.z = 6;
			root.add(wall, floor);
			await breathe();
			root.add(bake(awning(M, D.awning)));
			await breathe();
			const bow = bake(bigBow(M, D.bow));
			bow.position.set(0, D.bow.y, D.bow.z);
			root.add(bow);
			await breathe();

			const stand = new THREE.Group();
			stand.position.z = D.frame.z - 0.1;
			stand.name = 'item';
			frame = archFrame(M, D.frame.w, D.frame.h, bake(pearlBow(M, 1.15)));
			frame.position.set(0, D.frame.y, 0.1);
			const topCrown = bake(crown(M, { R: 0.66, h: 1.0 }));
			topCrown.position.set(0, D.frame.y + D.frame.h / 2 + 0.24, 0.1);
			stand.add(bake(plinth(M, D.stand)), frame, topCrown);
			root.add(stand);
			await breathe();

			// Right to left: the piece on the right came before, the one on the left comes next.
			sides = [1, -1].map((side) => {
				const small = archFrame(M, D.side.w, D.side.h, bake(pearlBow(M, 0.62)));
				small.position.y = D.side.y;
				const place = new THREE.Group();
				place.add(bake(plinth(M, { R: D.side.stand, h: 0.75, tiers: 1 })), small);
				place.position.set(side * D.side.x, 0, D.side.z);
				place.rotation.y = -side * D.side.turn;
				place.name = side > 0 ? 'prev' : 'next';
				root.add(place);
				return small;
			});
			await breathe();

			const arrows = [1, -1].map((side) => {
				const arrow = new THREE.Group();
				const light = bake(lantern(M, { s: D.nav.lantern, len: D.nav.chain }));
				light.position.set(0, -D.nav.drop, -0.1);
				arrow.add(bake(smallBow(M, { s: D.nav.size, chev: side })), light);
				arrow.position.set(side * D.nav.x, D.nav.y, D.nav.z);
				arrow.name = side > 0 ? 'prev' : 'next';
				arrow.userData.light = light;
				root.add(arrow);
				return arrow;
			});
			await breathe();

			const sign = nameplate(M, D.sign);
			sign.position.set(0, D.sign.y, D.sign.z);
			sign.name = 'item';
			writeSign = sign.userData.write;
			const lamp = new THREE.PointLight('#ffe2bd', 60, 20, 1.5);
			lamp.position.set(0, D.lamp, 3.5);
			root.add(sign, lamp);
			(await prepare(piece))();

			return {
				view: D.view,
				springs,
				busy: () => Boolean(playing),
				tick(time) {
					if (coming && Math.abs(springs.turn.t - springs.turn.x) < Math.PI) {
						coming();
						coming = null;
					}
					const t = time - START_TIME;
					stand.rotation.y = springs.turn.x + Math.sin(t * 0.45) * 0.07;
					topCrown.rotation.y = time * 0.25;
					bow.rotation.z = Math.sin(time * 0.7) * 0.008;
					arrows.forEach((arrow, i) => {
						arrow.position.x = (i ? -1 : 1) * (D.nav.x + Math.sin(time * 1.4) * 0.08);
						arrow.userData.light.rotation.z = Math.sin(time * 1.05 + i * 1.3) * 0.05;
					});
				}
			};
		},
		options
	);
	if (!stage) {
		album.dispose();
		return null;
	}
	stage.kick();

	return {
		internals: stage.internals,
		/** Turns the stand once around; it comes back with the given piece in the frame. */
		async show(next, direction = 1) {
			const request = ++latest;
			const putUp = await prepare(next);
			if (request !== latest) return;
			coming = putUp;
			springs.turn.t += Math.PI * 2 * direction;
			stage.kick();
		},
		dispose() {
			latest = -1;
			coming = null;
			endVideo();
			album.dispose();
			stage.dispose();
		}
	};
}
