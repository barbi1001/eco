/**
 * Measurements of the two scenes of the jewelry designer, like `layouts.js`: the atelier
 * at the top of its landing page, and the bench where the jewel is put together.
 * The top of the counter is y = 0.
 */
const WIDE_STILL = { width: 2000, height: 1044, overscan: 1.2 };
const TALL_STILL = { width: 1100, height: 1430, overscan: 1.04 };

export const ATELIER = {
	wide: {
		x: 0,
		wall: { w: 50, h: 21, s: 1.75, A: 0.34, y: 6 },
		counter: { w: 46, h: 3.2, d: 5, z: 0.4 },
		awning: { n: 27, wt: 38.1, wb: 42.9, yt: 12.0, yb: 10.6, zt: -1.4, zb: 0.7, drop: 1.05 },
		bow: { W: 4.6, H: 1.2, D: 0.75, y: 10.5, z: 1.9 },
		frame: { w: 7.2, h: 8.2, y: 4.85, z: -0.7 },
		stand: { R: 3.5, h: 0.45 },
		crown: { R: 0.6, y: 11.25, z: 1.7 },
		/** From the frame outwards, on both sides */
		jars: [
			{ x: 5.35, z: 1.0, s: 1.06, h: 1.75 },
			{ x: 7.15, z: -0.5, s: 1.25, h: 2.7 },
			{ x: 9.05, z: 0.8, s: 1.1, h: 2.05 }
		],
		/** The name in front of the counter; in the tall window the bar covers that place */
		sign: { width: 6.2, height: 1.05, y: -0.5, z: 3.2, text: 0.64, maxText: 5.4 },
		lamp: 8.6,
		view: {
			y: 5.4,
			lookY: 5.0,
			span: [20.4, 14.9],
			reserve: 0.085,
			shadow: 13,
			key: [-6, 15, 15]
		},
		still: WIDE_STILL
	},
	tall: {
		x: 0,
		wall: { w: 25.5, h: 27, s: 1.5, A: 0.34, y: 7 },
		counter: { w: 24, h: 6, d: 6, z: 1 },
		awning: { n: 21, wt: 19.6, wb: 22.9, yt: 14.6, yb: 13.0, zt: -0.5, zb: 1.2, drop: 1.2 },
		bow: { W: 3.4, H: 1.3, D: 0.7, y: 13.1, z: 2.1 },
		frame: { w: 7.0, h: 8.0, y: 6.2, z: -0.9 },
		stand: { R: 3.5, h: 1.75 },
		crown: { R: 0.56, y: 13.95, z: 2.0 },
		jars: [
			{ x: 1.02, z: 2.6, s: 0.8, h: 1.15 },
			{ x: 3.02, z: 2.3, s: 0.92, h: 1.5 }
		],
		lamp: 10,
		view: {
			y: 6.4,
			lookY: 5.75,
			span: [9.0, 18.2],
			reserve: 0.15,
			shadow: 11,
			key: [-6, 15, 15]
		},
		still: TALL_STILL
	}
};

export const BENCH = {
	wide: {
		x: -3.7,
		wall: { w: 50, h: 21, s: 1.75, A: 0.34, y: 6 },
		counter: { w: 46, h: 3.2, d: 5, z: 0.4 },
		bow: { W: 3.3, H: 0.95, D: 0.6, y: 10.35, z: 0.5 },
		frame: { w: 8.2, h: 9.55, y: 5.5, z: -0.7 },
		stand: { R: 4.0, h: 0.45 },
		crown: { R: 0.6, y: 10.95, z: 0.4 },
		jars: [
			{ x: 6.0, z: 0.8, s: 1.05, h: 1.75 },
			{ x: 7.85, z: -0.4, s: 1.2, h: 2.5 }
		],
		lamp: 8.6,
		view: {
			y: 6.0,
			lookY: 5.05,
			span: [21.4, 13.9],
			reserve: 0,
			shadow: 13,
			key: [-9, 15, 15]
		},
		still: WIDE_STILL
	},
	tall: {
		x: 0,
		wall: { w: 25.5, h: 27, s: 1.5, A: 0.34, y: 7 },
		counter: { w: 24, h: 6, d: 5, z: 0.4 },
		frame: { w: 8.2, h: 9.55, y: 5.4, z: -0.7 },
		stand: { R: 3.9, h: 0.3 },
		jars: [],
		lamp: 10,
		view: {
			y: 6.0,
			lookY: 5.45,
			span: [9.5, 11.9],
			reserve: 0,
			shadow: 9,
			key: [-6, 15, 15]
		},
		still: TALL_STILL
	}
};

/** Where the jewel is in a frame, and half of its size: the top of the arch goes around it. */
export const jewelSpot = ({ x, frame }) => ({
	x,
	y: frame.y + frame.h / 2 - frame.w / 2,
	z: frame.z + 0.72,
	size: frame.w / 2 - 1.12
});
