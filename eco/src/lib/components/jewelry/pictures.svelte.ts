import { SvelteMap } from 'svelte/reactivity';
import type { JewelryComponent, JewelryTemplate } from '$lib/types/jewelry';
import { withAll, type Design } from '$lib/utils/jewelLayout';
import { filterCompatibleComponents } from '$lib/utils/jewelryHelpers';
import { drawPreview } from '$lib/utils/previewGenerator';

/** Pictures of pieces and templates that were rendered on this page, by their key */
export const pictures = new SvelteMap<string, string>();
const asked = new Set<string>();

export const pieceKey = ({ id }: JewelryComponent) => `piece ${id}`;
export const templateKey = ({ id }: JewelryTemplate) => `template ${id}`;

type Photographer = typeof import('$lib/boutique/photographer.js');

async function take(
	keys: string[],
	shots: (photographer: Photographer) => ReturnType<Photographer['pieceShot']>[],
	size: number
) {
	keys.forEach((key) => asked.add(key));
	if (!keys.length) return;
	try {
		const photographer = await import('$lib/boutique/photographer.js');
		const taken = await photographer.photograph(shots(photographer), { size });
		taken.forEach((picture, i) => picture && pictures.set(keys[i], picture));
	} catch (error) {
		// The drawings of the catalogue stay instead.
		console.error('The pictures of the beads were not taken', error);
	}
}

/** Pieces that the shop has a photo of keep it. */
export function takePieces(components: JewelryComponent[]) {
	const wanted = components.filter((piece) => !piece.image && !asked.has(pieceKey(piece)));
	return take(wanted.map(pieceKey), ({ pieceShot }) => wanted.map(pieceShot), 176);
}

/** A white pearl everywhere, and the first charm or pendant that fits its place */
export function firstLook(template: JewelryTemplate, components: JewelryComponent[]) {
	const pearl =
		components.find(({ type, material }) => type === 'bead' && /פנינה|pearl/i.test(material)) ??
		components.find(({ type, isLetterBead }) => type === 'bead' && !isLetterBead);
	const placed = new Map<string, JewelryComponent>();
	for (const { id, type, size, required } of template.positions) {
		if (type === 'bead' || (!required && type !== 'pendant')) continue;
		const heart = filterCompatibleComponents(components, type, size).sort(
			(a, b) => Number(b.name.includes('לב')) - Number(a.name.includes('לב'))
		)[0];
		if (heart) placed.set(id, heart);
	}
	return pearl ? withAll(template, placed, 17, pearl) : placed;
}

export function takeTemplates(templates: JewelryTemplate[], components: JewelryComponent[]) {
	const wanted = templates.filter(
		(template) => !template.previewImage && !asked.has(templateKey(template))
	);
	return take(
		wanted.map(templateKey),
		({ jewelShot }) =>
			wanted.map((template) =>
				jewelShot({ template, placed: firstLook(template, components), wrist: 17 })
			),
		640
	);
}

const BLUSH = '#ffdbe7';
const PORTRAIT = 900;

/** The picture of a finished design, as a JPEG data URL; empty when there is no way to take it. */
export async function portrait(design: Design): Promise<string> {
	try {
		const { photograph, jewelShot } = await import('$lib/boutique/photographer.js');
		const [picture] = await photograph([jewelShot(design, 0.82)], {
			size: PORTRAIT,
			background: BLUSH,
			type: 'image/jpeg'
		});
		return picture ?? (await drawPreview(design, PORTRAIT, BLUSH));
	} catch (error) {
		console.error('The picture of the design was not taken', error);
		return '';
	}
}
