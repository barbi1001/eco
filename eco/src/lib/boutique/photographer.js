/**
 * Takes small pictures of jewels and beads while the page runs: for the tray of beads, for
 * templates without a photo and for the picture that is sent with an order.
 */
import * as THREE from 'three';
import { makeMats, disposeAll } from './kit.js';
import { createJewel, pieceOf } from './jewel.js';
import { breathe } from './stage.js';

/**
 * @typedef {(M: ReturnType<typeof makeMats>) => THREE.Object3D} Shot  builds what is in the
 *   picture. `userData.zoom` below 1 makes it smaller than the picture.
 */

/** One piece of the catalogue. Small beads look a little smaller than big ones. */
export const pieceShot = (component) => (M) => {
	const piece = pieceOf(M, component);
	const shot = new THREE.Group();
	shot.add(piece);
	if (component.type === 'bead') {
		shot.userData.zoom = 0.62 + 0.38 * Math.min(1, (component.diameter || 0.7) / 1.2);
	}
	return shot;
};

/** @param {import('./jewel.js').Design} design */
export const jewelShot =
	(design, zoom = 0.94) =>
	(M) => {
		const jewel = createJewel(M, { size: 2.6 });
		jewel.update(design, false);
		jewel.tick();
		jewel.group.userData.zoom = zoom;
		return jewel.group;
	};

/**
 * What metal and glass reflect: a bright studio. In the room of the shop they reflect its
 * pink walls, which on a small picture makes silver look brown.
 */
function studio(renderer) {
	const scene = new THREE.Scene();
	const light = (color, strength, [x, y, z], [w, h]) => {
		const panel = new THREE.Mesh(
			new THREE.PlaneGeometry(w, h),
			new THREE.MeshBasicMaterial({
				color: new THREE.Color(color).multiplyScalar(strength),
				side: THREE.DoubleSide
			})
		);
		panel.position.set(x, y, z);
		panel.lookAt(0, 0, 0);
		scene.add(panel);
	};
	scene.background = new THREE.Color('#dcdde4');
	light('#ffffff', 5, [-8, 12, 12], [12, 8]);
	light('#fff4f7', 1.6, [14, 4, 6], [8, 20]);
	light('#ffffff', 1.5, [0, 16, -4], [24, 12]);
	light('#ffe3ec', 0.9, [0, -14, 4], [26, 14]);
	light('#7d7480', 1, [-15, -2, 4], [5, 20]);
	const generator = new THREE.PMREMGenerator(renderer);
	const { texture } = generator.fromScene(scene, 0.03);
	disposeAll(scene);
	generator.dispose();
	return texture;
}

/** The pictures are taken one after the other: phones allow only a few 3D canvases. */
let line = Promise.resolve();

/**
 * Gives the pictures as data URLs, in order, or null for each when there is no WebGL.
 *
 * @param {Shot[]} shots
 * @param {{ size?: number, background?: string, type?: string, quality?: number }} [options]
 * @returns {Promise<(string | null)[]>}
 */
export function photograph(shots, options) {
	const taken = line.then(() => develop(shots, options));
	line = taken.catch(() => {});
	return taken;
}

async function develop(
	shots,
	{ size = 200, background, type = 'image/webp', quality = 0.86 } = {}
) {
	const canvas = document.createElement('canvas');
	let renderer;
	try {
		renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: !background });
	} catch {
		return shots.map(() => null);
	}
	renderer.setPixelRatio(1);
	renderer.setSize(size, size, false);
	renderer.toneMapping = THREE.NeutralToneMapping;
	renderer.toneMappingExposure = 1.02;

	const scene = new THREE.Scene();
	if (background) scene.background = new THREE.Color(background);
	const environment = studio(renderer);
	scene.environment = environment;
	scene.environmentIntensity = 0.85;
	const key = new THREE.DirectionalLight('#fff3df', 2.5);
	key.position.set(-7, 12, 16);
	scene.add(key, new THREE.HemisphereLight('#ffffff', '#f3b8cb', 0.6));
	const M = makeMats();
	const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
	const pictures = [];
	try {
		for (const shot of shots) {
			await breathe();
			const subject = shot(M);
			scene.add(subject);
			const { min, max } = new THREE.Box3().setFromObject(subject);
			const half = Math.max(max.x - min.x, max.y - min.y) / 2 / (subject.userData.zoom ?? 0.94);
			const middle = [(min.x + max.x) / 2, (min.y + max.y) / 2];
			Object.assign(camera, { left: -half, right: half, top: half, bottom: -half });
			camera.position.set(...middle, 30);
			camera.updateProjectionMatrix();
			renderer.render(scene, camera);
			pictures.push(canvas.toDataURL(type, quality));
			scene.remove(subject);
		}
	} finally {
		disposeAll(scene);
		for (const part of [...Object.values(M), ...Object.values(M.pearlShape)]) part.dispose?.();
		environment.dispose();
		renderer.dispose();
		renderer.forceContextLoss();
	}
	return pictures;
}
