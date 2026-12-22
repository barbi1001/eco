/**
 * Development helper: renders the still images the shop pages show before their 3D
 * scene is ready (and instead of it, without WebGL). Nothing on the site imports it.
 *
 * After changing a scene, run this in the browser console of the dev server and move
 * the downloaded files to `src/lib/img/home/` and `src/lib/img/shop/`:
 *
 *   (await import('/src/lib/boutique/poster.js')).downloadStills()
 */
import { mountHome } from './home.js';
import { mountCategory } from './category.js';
import { mountProduct } from './product.js';
import { renderBooth } from './booth.js';
import { HOME, CATEGORY, PRODUCT, VIEW_SLOPE, cameraDistance } from './layouts.js';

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
	}
};

export async function renderStills(quality = 0.74) {
	const out = {};
	for (const [name, { layout, mount, options, only }] of Object.entries(STILLS)) {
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

export async function downloadStills() {
	const pictures = { ...(await renderStills()), ...(await renderBooth()) };
	for (const [name, href] of Object.entries(pictures)) {
		const download = name.split('/').pop();
		Object.assign(document.createElement('a'), { download, href }).click();
	}
}
