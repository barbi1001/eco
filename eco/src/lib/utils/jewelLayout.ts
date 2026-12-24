import type { JewelryComponent, JewelryTemplate, TemplatePosition } from '$lib/types/jewelry';
import { BRACELET_GEOMETRY, beadDiameter } from './braceletCalculations';

/**
 * Where every piece of a jewel sits. The 3D scene, the buttons over it, the saved picture
 * and the admin's viewer all ask here, so they always agree.
 *
 * On a bracelet the beads touch each other like on a real string: each one takes as much of
 * the circle as its diameter, starting from the middle at the bottom. The number of places
 * follows from the size of the wrist and of the beads. Other jewels use the positions that
 * were drawn in their template, moved apart where the beads would overlap.
 *
 * Coordinates are those of the template's SVG: y goes down.
 */
export interface Slot extends TemplatePosition {
	/** Radius of what is in it, or of the mark that shows it is empty */
	r: number;
	/** How far lettering leans so that its feet point away from the middle, in radians */
	lean: number;
	/** It dangles from (x, y) instead of being centred on it */
	hangs: boolean;
}

/** A jewel with everything that was chosen for it */
export interface Design {
	template: JewelryTemplate;
	placed: Map<string, JewelryComponent>;
	/** in centimetres, for a bracelet */
	wrist: number;
}

/**
 * The SVG transform that puts a drawing of the catalogue into its place. The drawings are
 * 20 units wide, with a margin of 2 around them.
 */
export const drawingAt = ({ x, y, r, hangs }: Slot) =>
	`translate(${x} ${hangs ? y + r : y}) scale(${r / 8}) translate(-10 -10)`;

/** The circle of a bracelet, in the coordinates of its template */
export const RING = { x: 250, y: 250, r: 165 };

const EMPTY_CM = 0.8;
const SMALLEST_EMPTY_CM = 0.35;
/** Beads give a little when they are strung. */
const SLACK_CM = 0.05;
/** Charms are measured without the ring they hang from, and look lost at their bare size. */
const DANGLE = 1.2;
/** The room under the circle, for the pendant of the narrowest bracelet */
const LARGEST_DANGLE = 50;
/** How many units of a drawn template are a centimetre */
const DRAWN_CM = 31;

const EXTRA = 'generated_bead_';
export const isExtraSlot = (id: string) => id.startsWith(EXTRA);

type Placed = Map<string, JewelryComponent>;

/** Length for beads on a bracelet, in centimetres */
export const beadSpace = (wrist: number) =>
	Math.max(0, wrist + BRACELET_GEOMETRY.easeAllowance - BRACELET_GEOMETRY.claspSpace);

const unitsPerCm = (wrist: number) =>
	(2 * Math.PI * RING.r) / (wrist + BRACELET_GEOMETRY.easeAllowance);

const usedSpace = (placed: Placed, without?: string) => {
	let sum = 0;
	for (const [id, component] of placed) {
		if (component.type === 'bead' && id !== without) sum += beadDiameter(component);
	}
	return sum;
};

/** Whether `component` fits at `slotId`, in place of what is there now */
export const fitsAt = (
	placed: Placed,
	slotId: string,
	component: JewelryComponent,
	wrist: number
): boolean =>
	component.type !== 'bead' ||
	usedSpace(placed, slotId) + beadDiameter(component) <= beadSpace(wrist) + SLACK_CM;

/**
 * The places for beads on both sides of the middle, from the inside out. The first half of
 * the template's positions goes down the right side. A longer string continues, next to the
 * clasp, with places the template does not have.
 */
function strands(template: JewelryTemplate): ((index: number) => TemplatePosition)[] {
	const beads = template.positions.filter(({ type }) => type === 'bead');
	const middle = Math.ceil(beads.length / 2);
	const sides = [beads.slice(0, middle).reverse(), beads.slice(middle)];
	return sides.map((known, side) => (index) => {
		if (index < known.length) return known[index];
		const number = (index - known.length) * 2 + side + 1;
		return { id: EXTRA + number, x: 0, y: 0, type: 'bead', size: 'medium', required: false };
	});
}

/** The places for beads that are in use, or can be, on each side of the middle */
function stringUp(template: JewelryTemplate, placed: Placed, wrist: number) {
	const space = beadSpace(wrist) + SLACK_CM;
	const [right, left] = strands(template);
	const beads = [...placed].filter(([, { type }]) => type === 'bead').map(([id]) => id);

	const reach = [right, left].map((at) => {
		let last = 0;
		let found = 0;
		const mine = new Set(beads);
		// No string is longer than this, even with the smallest beads.
		for (let i = 0; i < 60 && found < beads.length; i++) {
			if (mine.has(at(i).id)) {
				last = i + 1;
				found += 1;
			}
		}
		return last;
	});

	let holes = 0;
	[right, left].forEach((at, side) => {
		for (let i = 0; i < reach[side]; i++) if (!placed.has(at(i).id)) holes += 1;
	});
	const free = space - usedSpace(placed);
	const hole = holes ? Math.min(EMPTY_CM, Math.max(SMALLEST_EMPTY_CM, free / holes)) : EMPTY_CM;

	const sides = [right, left].map((at, side) =>
		Array.from({ length: reach[side] }, (_, i) => {
			const slot = at(i);
			const component = placed.get(slot.id);
			return { slot, cm: component ? beadDiameter(component) : hole };
		})
	);
	const length = (side: number) => sides[side].reduce((sum, { cm }) => sum + cm, 0);
	while (length(0) + length(1) + EMPTY_CM <= space) {
		const side = length(1) < length(0) ? 1 : 0;
		sides[side].push({ slot: [right, left][side](sides[side].length), cm: EMPTY_CM });
	}

	// The name is what has to be in the middle; without one, the whole string is.
	let offset = (length(0) - length(1)) / 2;
	const reads = sides.map((side) => {
		let from = 0;
		let end = 0;
		for (const { slot, cm } of side) {
			from += cm;
			if (placed.get(slot.id)?.isLetterBead) end = from;
		}
		return end;
	});
	if (reads[0] + reads[1] > 0) offset = (reads[0] - reads[1]) / 2;
	const loop = wrist + BRACELET_GEOMETRY.easeAllowance;
	return { sides, offset, clasp: (length(0) - length(1) + loop) / 2 - offset };
}

/** The angle of the clasp from the bottom of the circle, counterclockwise in radians */
export const claspAngle = (template: JewelryTemplate, placed: Placed, wrist: number) =>
	(stringUp(template, placed, wrist).clasp * unitsPerCm(wrist)) / RING.r;

function braceletSlots(template: JewelryTemplate, placed: Placed, wrist: number): Slot[] {
	const units = unitsPerCm(wrist);
	/** `cm` along the string from the bottom, to the right */
	const at = (cm: number) => {
		const angle = (cm * units) / RING.r;
		return {
			x: RING.x + Math.sin(angle) * RING.r,
			y: RING.y + Math.cos(angle) * RING.r,
			lean: angle
		};
	};
	const { sides, offset, clasp } = stringUp(template, placed, wrist);
	const [right, left] = sides.map((beads, side) => {
		let from = 0;
		return beads.map(({ slot, cm }): Slot => {
			const middle = from + cm / 2;
			from += cm;
			const place = at((side ? -middle : middle) - offset);
			return { ...slot, ...place, r: (cm * units) / 2, hangs: false };
		});
	});

	const dangling = template.positions
		.filter(({ type }) => type !== 'bead')
		.map((position): Slot => {
			const component = placed.get(position.id);
			const cm = (component ? beadDiameter(component) : EMPTY_CM) * DANGLE;
			// At the bottom it hangs in the middle; at the top, from the ends of the clasp.
			const low = position.y > RING.y;
			const place = at(low ? 0 : clasp + (position.x > RING.x ? -0.5 : 0.5));
			const r = Math.min((cm * units) / 2, LARGEST_DANGLE);
			return { ...position, ...place, lean: 0, r, hangs: true };
		});
	return [...right.reverse(), ...left, ...dangling];
}

function drawnSlots(template: JewelryTemplate, placed: Placed): Slot[] {
	const slots = template.positions.map((position): Slot => {
		const component = placed.get(position.id);
		const hangs = position.type === 'pendant';
		const bare = component ? beadDiameter(component) : EMPTY_CM;
		const cm = position.type === 'bead' ? bare : bare * (hangs ? DANGLE : 1.4);
		return { ...position, r: (cm * DRAWN_CM) / 2, lean: 0, hangs };
	});
	const beads = slots.filter(({ type }) => type === 'bead');
	for (let round = 0; round < 24; round++) {
		beads.forEach((a, i) => {
			for (const b of beads.slice(i + 1)) {
				const dx = b.x - a.x;
				const dy = b.y - a.y;
				const apart = Math.hypot(dx, dy) || 1;
				const push = (a.r + b.r - apart) / 2;
				if (push <= 0) continue;
				a.x -= (dx / apart) * push;
				a.y -= (dy / apart) * push;
				b.x += (dx / apart) * push;
				b.y += (dy / apart) * push;
			}
		});
	}
	// Whatever dangles stays under the last bead above it.
	for (const slot of slots.filter(({ hangs }) => hangs)) {
		const above = beads
			.filter(({ x, y }) => Math.abs(x - slot.x) < 40 && y < slot.y + 20)
			.sort((a, b) => b.y - a.y)[0];
		if (above) slot.y = above.y + above.r;
	}
	return slots;
}

export const isBracelet = (template: JewelryTemplate) =>
	template.isBracelet === true || template.category === 'bracelet';

/** Every place of the jewel, in the order in which it is strung */
export const slotsOf = (template: JewelryTemplate, placed: Placed, wrist = 17): Slot[] =>
	isBracelet(template) ? braceletSlots(template, placed, wrist) : drawnSlots(template, placed);

/** What the picture of a jewel is centred on, and half of the larger side of it */
export function frameOf(template: JewelryTemplate): { x: number; y: number; half: number } {
	if (isBracelet(template)) return { x: RING.x, y: RING.y, half: RING.r };
	const xs = template.positions.map(({ x }) => x);
	const ys = template.positions.map(({ y }) => y);
	const [left, right, top, bottom] = [
		Math.min(...xs),
		Math.max(...xs),
		Math.min(...ys),
		Math.max(...ys)
	];
	return {
		x: (left + right) / 2,
		y: (top + bottom) / 2,
		half: Math.max(right - left, bottom - top) / 2 || 100
	};
}

/**
 * Takes beads off next to the clasp until the rest fits the wrist. Gives the places that
 * were emptied.
 */
export function overflowing(template: JewelryTemplate, placed: Placed, wrist: number): string[] {
	const left = new Map(placed);
	const removed: string[] = [];
	const [a, b] = strands(template);
	const order: string[] = [];
	for (let i = 59; i >= 0; i--) order.push(a(i).id, b(i).id);
	for (const id of order) {
		if (usedSpace(left) <= beadSpace(wrist) + SLACK_CM) break;
		if (left.get(id)?.type === 'bead' && left.delete(id)) removed.push(id);
	}
	return removed;
}

/** The bead that follows a place on the way to the clasp, unless that is a letter */
export function beadBeside(
	template: JewelryTemplate,
	placed: Placed,
	slotId: string
): JewelryComponent | undefined {
	for (const at of strands(template)) {
		const side = Array.from({ length: 60 }, (_, i) => at(i).id);
		const index = side.indexOf(slotId);
		if (index < 0) continue;
		const next = side.slice(index + 1).find((id) => placed.has(id));
		const bead = next && placed.get(next);
		return bead && !bead.isLetterBead ? bead : undefined;
	}
}

/**
 * Strings the letters in the middle, at the bottom of the circle, so that they read from
 * the right in Hebrew and from the left in English. `letters` are in reading order, with
 * null for a space, which keeps the bead that is there. Beads next to the clasp make room.
 */
export function withLetters(
	template: JewelryTemplate,
	placed: Placed,
	wrist: number,
	letters: (JewelryComponent | null)[],
	leftToRight: boolean
): Placed {
	const result = new Map(placed);
	const [right, left] = strands(template);
	const half = Math.ceil(letters.length / 2);
	const fromTheRight = leftToRight ? [...letters].reverse() : letters;
	fromTheRight.forEach((letter, i) => {
		const slot = i < half ? right(half - 1 - i) : left(i - half);
		if (letter) result.set(slot.id, letter);
	});
	for (const id of overflowing(template, result, wrist)) result.delete(id);
	return result;
}

/** Puts `component` in every empty place for beads, until the jewel is full. */
export function withAll(
	template: JewelryTemplate,
	placed: Placed,
	wrist: number,
	component: JewelryComponent
): Placed {
	const result = new Map(placed);
	for (;;) {
		const slot = slotsOf(template, result, wrist).find(
			({ id, type }) => type === 'bead' && !result.has(id)
		);
		if (!slot) return result;
		if (isBracelet(template) && !fitsAt(result, slot.id, component, wrist)) return result;
		result.set(slot.id, component);
	}
}
