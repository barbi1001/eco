/**
 * Makes src/lib/boutique/arabic.json, the Arabic letters of the 3D signs, from the Lemonada
 * font (SIL Open Font License, see static/fonts/Lemonada-OFL.txt). Run it again only to
 * change the font or its size:
 *
 *   npm i --no-save fontkit @fontsource/lemonada
 *   node scripts/arabic-letters.mjs
 *
 * Another font has to join its letters along one straight line. In fonts that join them at
 * a slant, such as Rakkas, they come out torn apart, because three.js only sets them in a row.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import * as fontkit from 'fontkit';
import { ALONE } from '../src/lib/boutique/arabic.js';

const SOURCE = 'node_modules/@fontsource/lemonada/files/lemonada-arabic-700-normal.woff';
const TARGET = 'src/lib/boutique/arabic.json';
/** Lemonada is drawn larger than MakabiYG, the font of the other languages. `size-adjust` in app.css is the same. */
const SCALE = 0.8;

const font = fontkit.create(readFileSync(SOURCE));
const { resolution } = JSON.parse(readFileSync('src/lib/boutique/font.json', 'utf8'));
const unit = (value) => Math.round((value * SCALE * resolution) / font.unitsPerEm);

const COMMANDS = { moveTo: 'm', lineTo: 'l', quadraticCurveTo: 'q', bezierCurveTo: 'b' };
/** three.js wants the end of a curve before its control points. */
const outline = (glyph) =>
	glyph.path.commands
		.filter(({ command }) => COMMANDS[command])
		.map(({ command, args }) =>
			[COMMANDS[command], ...[...args.slice(-2), ...args.slice(0, -2)].map(unit)].join(' ')
		)
		.join(' ');

// The joined forms of the letters, and the Arabic comma, semicolon and question mark.
const codes = [0x60c, 0x61b, 0x61f];
for (let code = 0xfe80; code <= 0xfefc; code++) codes.push(code);

const glyphs = {};
for (const code of codes) {
	const form = String.fromCodePoint(code);
	const known = [form, ALONE.get(form)].find((ch) => ch && font.hasGlyphForCodePoint(ch.codePointAt(0)));
	if (!known) {
		console.warn(`${SOURCE} has no ${form}`);
		continue;
	}
	const glyph = font.glyphForCodePoint(known.codePointAt(0));
	glyphs[form] = { ha: unit(glyph.advanceWidth), o: outline(glyph) };
}
writeFileSync(TARGET, JSON.stringify({ resolution, glyphs }));
console.log(`${Object.keys(glyphs).length} letters`);
