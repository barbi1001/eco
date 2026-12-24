import type { JewelryComponent } from '$lib/types/jewelry';
import { isLetterBeadComponent } from '$lib/utils/jewelryHelpers';

export interface Line {
	name: string;
	count: number;
	/** of one */
	price: number;
}

/** What a jewel is made of, with equal pieces together. All its letters are one line. */
export function receiptOf(pieces: Iterable<JewelryComponent>): Line[] {
	const lines = new Map<string, Line>();
	for (const piece of pieces) {
		const letter = isLetterBeadComponent(piece);
		const name = letter ? 'חרוזי אותיות' : piece.name;
		const key = `${name} ${piece.price}`;
		const line = lines.get(key) ?? { name, count: 0, price: piece.price };
		line.count += 1;
		lines.set(key, line);
	}
	return [...lines.values()].sort((a, b) => b.count - a.count);
}
