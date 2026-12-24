/**
 * Measurements of the 3D scenes, in scene units. Kept apart from three.js so the
 * pages can line HTML up with a scene before (or without) loading it.
 *
 * Every scene has two compositions: `wide`, and `tall` for portrait screens.
 */

export const FOV = 26;
/** Half-height of the view at distance 1. */
export const VIEW_SLOPE = Math.tan((FOV * Math.PI) / 360);
/**
 * Portrait screens get the tall composition. Scenes with page content beside them switch
 * earlier, on any narrow window. Both queries are repeated in the CSS of Boutique.svelte.
 */
export const TALL_QUERY = '(max-aspect-ratio: 9/10)';
export const NARROW_QUERY = '(max-aspect-ratio: 9/10), (max-width: 799px)';
/** The time a scene takes to fade in over its still image. */
export const FADE_MS = 600;

/**
 * @typedef {object} View
 * @property {number} y        camera height
 * @property {number} lookY    height the camera looks at
 * @property {[number, number]} span  width and height that must always stay in view
 * @property {number} reserve  share of the height, at the bottom, that page controls may cover
 * @property {number} shadow   half-size of the area that receives shadows
 * @property {[number, number, number]} key  position of the main light
 */

/**
 * The stills are larger than the framed view by `overscan`, so they can sit exactly
 * where the live scene will appear on any window shape.
 */
const WIDE_STILL = { width: 2000, height: 1044, overscan: 1.2 };
const TALL_STILL = { width: 1100, height: 1430, overscan: 1.04 };

export const HOME = {
	wide: {
		door: { width: 8.6, height: 5.35, y: 0.35 },
		bow: { W: 6.6, H: 2.25, D: 1.1, y: 9.05 },
		train: {
			strands: [
				[0.27, 1.4],
				[0.8, 1.15],
				[1.35, 1.5],
				[1.95, 1.25],
				[2.6, 1.85],
				[3.25, 1.4]
			],
			r: 0.08
		},
		awning: { n: 13, wt: 12.5, wb: 17.4, yt: 8.0, yb: 6.55, zt: 0.6, zb: 2.4, drop: 1.12 },
		wall: { w: 46, h: 21, y0: -4.34, bw: 1.5, bh: 0.78 },
		post: 1.0,
		steps: { margin: 3.6, ground: 60 },
		quilt: 1.5,
		stand: { R: 2.5, h: 1.25 },
		crown: { R: 1.55, h: 2.05 },
		sign: { width: 5.2, height: 1.0, y: 0.95, z: 1.05, text: 0.64, maxText: 4.4 },
		nav: { x: 7.35, y: 3.3, z: 0.7, size: 1.25 },
		view: {
			y: 5.6,
			lookY: 5.35,
			span: [18.6, 12.3],
			reserve: 0.085,
			shadow: 13,
			key: [-7, 15, 16]
		},
		still: WIDE_STILL
	},
	tall: {
		door: { width: 5, height: 6.7, y: 0.5 },
		bow: { W: 3.62, H: 1.95, D: 0.95, y: 13.15 },
		train: {
			strands: [
				[0.27, -2.1],
				[0.8, -2.4],
				[2.95, 1.35],
				[3.45, 0.95]
			],
			flare: 3.3
		},
		awning: { n: 11, wt: 5.6, wb: 8.1, yt: 12.05, yb: 9.05, zt: 0.5, zb: 2.1, drop: 1.35 },
		wall: { w: 25, h: 23.75, y0: -3.9, bw: 1.25, bh: 0.95 },
		post: 0.62,
		steps: { margin: 1.6, ground: 30 },
		quilt: 1.25,
		stand: { R: 1.75, h: 1.3 },
		crown: { R: 1.2, h: 2.0 },
		sign: { width: 4.3, height: 0.98, y: 1.12, z: 0.95, text: 0.62, maxText: 3.6 },
		nav: { x: 2.86, y: 3.95, z: 1.25, size: 1.16 },
		view: {
			y: 6.7,
			lookY: 6.5,
			span: [8.5, 19.6],
			reserve: 0.16,
			shadow: 11,
			key: [-7, 15, 16]
		},
		still: TALL_STILL
	}
};

export const CATEGORY = {
	wide: {
		wall: { w: 50, h: 21, s: 1.75, A: 0.34, y: 7 },
		awning: { n: 27, wt: 38.1, wb: 42.9, yt: 12.0, yb: 10.6, zt: -1.4, zb: 0.7, drop: 1.05 },
		bow: { W: 4.6, H: 1.2, D: 0.75, y: 10.55, z: 1.9 },
		stand: { R: 3.5, h: 1.15 },
		frame: { w: 5.0, h: 6.0, y: 4.45, z: -0.2 },
		side: { x: 7.9, z: -1.2, turn: 0.4, w: 2.9, h: 4.1, y: 3.08, stand: 2.0 },
		nav: { x: 4.75, y: 7.75, z: 1.0, size: 1.05, lantern: 0.8, chain: 1.7, drop: 2.15 },
		sign: { width: 7.6, height: 1.12, y: 0.66, z: 3.7, text: 0.68, maxText: 6.8 },
		lamp: 8.6,
		view: {
			y: 6.3,
			lookY: 5.2,
			span: [19.4, 14.0],
			reserve: 0.085,
			shadow: 13,
			key: [-6, 15, 15]
		},
		still: WIDE_STILL
	},
	tall: {
		wall: { w: 25.5, h: 27, s: 1.5, A: 0.34, y: 9 },
		awning: { n: 21, wt: 19.6, wb: 22.9, yt: 17.6, yb: 16.0, zt: -0.5, zb: 1.2, drop: 1.25 },
		bow: { W: 3.4, H: 1.35, D: 0.7, y: 16.1, z: 2.1 },
		stand: { R: 3.3, h: 1.15 },
		frame: { w: 5.7, h: 8.0, y: 5.45, z: 0.1 },
		side: { x: 4.75, z: -2.8, turn: 0.4, w: 2.2, h: 3.3, y: 2.68, stand: 1.4 },
		nav: { x: 3.15, y: 12.9, z: 1.2, size: 0.86, lantern: 0.62, chain: 1.5, drop: 1.75 },
		sign: { width: 7.2, height: 1.1, y: 0.72, z: 3.4, text: 0.64, maxText: 6.4 },
		lamp: 11,
		view: {
			y: 8.4,
			lookY: 7.45,
			span: [9.0, 20.4],
			reserve: 0.1,
			shadow: 11,
			key: [-6, 15, 15]
		},
		still: TALL_STILL
	}
};

export const PRODUCT = {
	wide: {
		x: -4.4,
		wall: { w: 48, h: 23, y0: -7.5, bw: 1.55, bh: 0.82 },
		window: { w: 8.0, h: 6.7 },
		awning: { n: 11, wt: 8.2, wb: 10.6, yt: 9.2, yb: 7.75, zt: 0.4, zb: 2.5, drop: 1.02 },
		bow: { W: 3.7, H: 1.2, D: 0.65, y: 9.15 },
		train: {
			strands: [
				[0.28, 1.65],
				[0.82, 1.25],
				[1.4, 1.6],
				[2.0, 1.15],
				[2.6, 1.75]
			]
		},
		stand: { R: 2.3, h: 0.62 },
		cube: { size: 4.0, y: 3.26, z: 1.45, turn: -0.42 },
		lanterns: true,
		heart: { size: 1.12, x: 3.75, y: 5.35, z: 3.7 },
		buy: { size: 0.95, x: 9.15, y: 0.25, z: 2.6 },
		view: { y: 4.9, lookY: 4.35, span: [20.8, 14.0], reserve: 0, shadow: 13, key: [-8, 14, 15] },
		still: WIDE_STILL
	},
	tall: {
		x: 0,
		wall: { w: 20.3, h: 22.5, y0: -8, bw: 1.35, bh: 0.82 },
		window: { w: 6.6, h: 6.4 },
		awning: { n: 9, wt: 6.2, wb: 8.2, yt: 8.7, yb: 7.4, zt: 0.4, zb: 2.3, drop: 1.0 },
		bow: { W: 2.9, H: 1.2, D: 0.65, y: 8.75 },
		train: {
			strands: [
				[0.27, 1.6],
				[0.75, 1.2],
				[1.25, 1.5],
				[1.8, 1.1],
				[2.35, 1.6]
			]
		},
		stand: { R: 2.15, h: 0.62 },
		cube: { size: 3.5, y: 3.01, z: 1.45, turn: -0.42 },
		lanterns: false,
		heart: { size: 1.05, x: 2.5, y: 5.25, z: 3.7 },
		buy: { size: 0.8, x: 0, y: -3.35, z: 2.6 },
		view: { y: 4.15, lookY: 3.4, span: [8.9, 17.9], reserve: 0, shadow: 11, key: [-8, 14, 15] },
		still: TALL_STILL
	}
};

/** How far the camera stands from the middle of a scene whose height fills the frame. */
export const cameraDistance = (height) => height / 2 / VIEW_SLOPE + 2;

/**
 * What the CSS needs to draw a still image, and HTML placed in scene units over it,
 * exactly where the live scene will be: CSS perspective works like the camera does.
 */
export function framing({ view, still }) {
	const distance = cameraDistance(view.span[1]);
	const seen = 2 * VIEW_SLOPE * still.overscan;
	return {
		ratio: view.span[0] / view.span[1],
		reserve: view.reserve,
		overscan: still.overscan,
		shape: still.width / still.height,
		eye: 1 / seen,
		units: distance * seen,
		look: view.lookY,
		tilt: `${-Math.atan((view.y - view.lookY) / distance)}rad`
	};
}
