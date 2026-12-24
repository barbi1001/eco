/**
 * Development helper: renders the still images the shop pages show before their 3D
 * scene is ready (and instead of it, without WebGL). Nothing on the site imports it.
 *
 * After changing a scene, run this in the browser console of the dev server and move
 * the downloaded files to the folders of `src/lib/img/` that their names begin with:
 *
 *   (await import('/src/lib/boutique/poster.js')).downloadStills()
 */
import { mountHome } from './home.js';
import { mountCategory } from './category.js';
import { mountProduct } from './product.js';
import { renderBooth } from './booth.js';
import { mountAtelier } from './atelier.js';
import { HOME, CATEGORY, PRODUCT, VIEW_SLOPE, cameraDistance } from './layouts.js';
import { ATELIER, BENCH } from './studio-layouts.js';
import { photograph, pieceShot, jewelShot } from './photographer.js';
import {
	SAMPLE_BEADS,
	SAMPLE_NAME,
	SAMPLE_SIGN,
	sampleDesign,
	sampleLetter
} from '$lib/utils/jewelSamples';
import { componentsApi, templatesApi } from '$lib/api/strapiClient';
import { firstLook } from '$lib/components/jewelry/pictures.svelte';

/** Names, prices and photos come from the shop's data, so the pages draw those in HTML. */
const STILLS = {
	'home/closed': { layout: HOME, mount: mountHome },
	'home/open': { layout: HOME, mount: mountHome, options: { open: true } },
	'shop/category': { layout: CATEGORY, mount: mountCategory },
	'shop/product': { layout: PRODUCT, mount: mountProduct },
	/** Only the balloon, on a transparent image: it hangs in front of the photos. */
	'shop/balloon': {
		layout: PRODUCT,
		mount: mountProduct,
		options: { transparent: true },
		only: 'balloon'
	},
	'studio/atelier': {
		layout: ATELIER,
		mount: mountAtelier,
		options: {
			layout: ATELIER,
			design: sampleDesign(SAMPLE_NAME, SAMPLE_BEADS[0]),
			jars: SAMPLE_BEADS,
			sign: SAMPLE_SIGN
		}
	},
	/** The page draws the jewel that is being made over it. */
	'studio/bench': {
		layout: BENCH,
		mount: mountAtelier,
		options: { layout: BENCH, jars: SAMPLE_BEADS }
	}
};

/** `folder` limits it to the stills whose names begin with it. */
export async function renderStills({ folder = '', quality = 0.74 } = {}) {
	const out = {};
	for (const [name, { layout, mount, options, only }] of Object.entries(STILLS)) {
		if (!name.startsWith(folder)) continue;
		for (const composition of ['wide', 'tall']) {
			const { width, height, overscan } = layout[composition].still;
			const canvas = document.createElement('canvas');
			const scene = await mount(canvas, { ...options, tall: composition === 'tall' });
			const { renderer, camera, view, render, setDistance } = scene.internals;
			renderer.setPixelRatio(1);
			renderer.setSize(width, height, false);
			camera.clearViewOffset();
			camera.aspect = width / height;
			camera.fov = (Math.atan(VIEW_SLOPE * overscan) * 360) / Math.PI;
			camera.updateProjectionMatrix();
			setDistance(cameraDistance(view.span[1]));
			if (only) {
				const part = scene.internals[only];
				for (const other of part.parent.children) other.visible = other === part;
			}
			render();
			out[`${name}-${composition}.webp`] = canvas.toDataURL('image/webp', quality);
			scene.dispose();
		}
	}
	return out;
}

/** Pieces on the landing page of the jewelry designer, by their names in the catalogue */
const PIECES = {
	'bead-pearl': 'חרוז פנינה לבנה',
	'bead-gold': 'חרוז זהב קלאסי',
	'bead-silver': 'חרוז כסף קלאסי',
	'bead-pink': 'חרוז קריסטל ורוד',
	'bead-blue': 'חרוז קריסטל כחול',
	'bead-wood': 'חרוז עץ טבעי',
	'charm-heart': 'קסם לב זהב',
	'charm-star': 'קסם כוכב זהב',
	'charm-hamsa': 'קסם חמסה זהב',
	'charm-eye': 'קסם עין כחולה',
	'charm-key': 'קסם מפתח זהב',
	'charm-anchor': 'קסם עוגן כסף',
	'charm-butterfly': 'קסם פרפר כסף',
	'pendant-heart': 'תליון לב גדול זהב',
	'pendant-tree': 'תליון עץ החיים',
	'pendant-star': 'תליון מגן דוד כסף',
	'pendant-infinity': 'תליון אינפיניטי כסף'
};
const LETTERS = { alef: 'א', he: 'ה', bet: 'ב', l: 'l', o: 'o', v: 'v', e: 'e' };

/** The pictures of that page, from the pieces and the templates of the live catalogue. */
export async function renderSamples() {
	const [components, templates] = await Promise.all([
		componentsApi.getAll(),
		templatesApi.getAll()
	]);
	const piece = (name) => {
		const found = components.find((component) => component.name === name);
		if (!found) throw new Error(`The catalogue has no ${name}`);
		return found;
	};
	const small = [
		...Object.entries(PIECES).map(([file, name]) => [file, pieceShot(piece(name))]),
		...Object.entries(LETTERS).map(([file, letter]) => [
			`letter-${file}`,
			pieceShot({ ...sampleLetter(letter), diameter: 1.2 })
		])
	];

	const [pearl, pink, gold] = SAMPLE_BEADS;
	const golden = sampleDesign('', gold);
	[...golden.placed.keys()].forEach((id, i) => i % 3 === 1 && golden.placed.set(id, pink));
	golden.placed.set('clasp_right_charm', piece(PIECES['charm-star']));
	const named = sampleDesign('שיר', pearl);
	named.placed.set('pendant_center', piece(PIECES['pendant-heart']));
	const bow = (category) => {
		const template = templates.find((one) => one.category === category);
		return { template, placed: firstLook(template, components), wrist: 17 };
	};
	const large = Object.entries({
		'look-pearl': sampleDesign('', pearl),
		'look-gold': golden,
		'look-name': named,
		'bow-necklace': bow('necklace'),
		'bow-earrings': bow('earrings')
	}).map(([file, design]) => [file, jewelShot(design)]);

	const out = {};
	for (const [shots, size] of [
		[small, 200],
		[large, 640]
	]) {
		const taken = await photograph(
			shots.map(([, shot]) => shot),
			{ size }
		);
		shots.forEach(([file], i) => (out[`studio/${file}.webp`] = taken[i]));
	}
	return out;
}

export async function downloadStills() {
	const pictures = {
		...(await renderStills()),
		...(await renderBooth()),
		...(await renderSamples())
	};
	for (const [name, href] of Object.entries(pictures)) {
		const download = name.split('/').pop();
		Object.assign(document.createElement('a'), { download, href }).click();
	}
}
