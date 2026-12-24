import type { Design } from './jewelLayout';
import { drawingAt, frameOf, isBracelet, RING, slotsOf } from './jewelLayout';
import { prepareSvgForRendering } from './svgSanitizer';

/**
 * The picture of a jewel from the drawings of the catalogue, for browsers that cannot
 * render it. `boutique/photographer.js` takes the real one.
 */
export async function drawPreview(design: Design, size: number, background: string) {
	const { template, placed, wrist } = design;
	const { x, y, half } = frameOf(template);
	const reach = half * 1.3;
	const pieces = slotsOf(template, placed, wrist)
		.filter(({ id }) => placed.has(id))
		.map((slot) => {
			const drawing = prepareSvgForRendering(placed.get(slot.id)!.svgElement);
			return `<g transform="${drawingAt(slot)}">${drawing}</g>`;
		});
	const string = isBracelet(template)
		? `<circle cx="${RING.x}" cy="${RING.y}" r="${RING.r}" fill="none" stroke="#bf953f" stroke-width="3"/>`
		: '';
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"
		viewBox="${x - reach} ${y - reach} ${reach * 2} ${reach * 2}">${string}${pieces.join('')}</svg>`;

	const image = new Image();
	image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
	await image.decode();
	const canvas = document.createElement('canvas');
	canvas.width = canvas.height = size;
	const pen = canvas.getContext('2d');
	if (!pen) throw new Error('No canvas to draw on');
	pen.fillStyle = background;
	pen.fillRect(0, 0, size, size);
	pen.drawImage(image, 0, 0, size, size);
	return canvas.toDataURL('image/jpeg', 0.86);
}
