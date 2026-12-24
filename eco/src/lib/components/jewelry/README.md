# The jewelry designer

Two pages, in the 3D boutique of the shop:

- `/tachshit-ishi` is the way in: `AtelierRoom.svelte`, a room with a sample bracelet to play
  with, and the explanations under it.
- `/customjewelry` is the designer. The step is in the store, and each has its own part:
  `TemplateGallery` (which jewel), `DesignerRoom` with `BenchPanel` (beads, name, size) or
  `ReceiptPanel` (summary), and `JewelOrder` (the order form of the shop).

What a jewel looks like:

- `utils/jewelLayout.ts` says where every piece of a design goes. The 3D scene, the flat
  drawing for browsers without WebGL and the admin's viewer all follow it.
- `boutique/jewel.js` builds the jewel, `boutique/atelier.js` the room around it, and
  `boutique/studio-layouts.js` has the measurements of both rooms.
- `boutique/photographer.js` takes the small pictures of pieces and templates, and the one that
  goes with an order. `pictures.svelte.ts` keeps them.

The still images in `img/studio` come from these scenes, see `boutique/poster.js`. Render them
again when a scene changes.

The templates and the pieces come from Strapi. `utils/designMemory.ts` is what the browser
remembers: the design in progress, and what was strung on the landing page.
