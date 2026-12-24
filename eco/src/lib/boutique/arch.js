/** The arch of the boutique's frames: straight sides and a round top. */
import * as THREE from 'three';
import { V } from './kit.js';

/** `grow` moves the whole outline outwards. The origin is the middle of the arch. */
export function arch(w, h, grow = 0) {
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

export const outline = (shape, n, z) =>
	shape
		.getSpacedPoints(n)
		.slice(0, -1)
		.map((p) => V(p.x, p.y, z));
