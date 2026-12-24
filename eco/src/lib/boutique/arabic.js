/**
 * Arabic letters change shape by their neighbours. A browser does that by itself, but
 * three.js only sets one glyph after the other, so the signs of the 3D scenes get their
 * text with every letter already replaced by its joined form (U+FE80 to U+FEFC).
 */

/** In the order Unicode gives their forms. */
const LETTERS = 'ءآأؤإئابةتثجحخدذرزسشصضطظعغفقكلمنهوىي';
/** These join the letter before them, never the one after. */
const LAST = 'آأؤإاةدذرزوى';

/** The forms of each letter: alone, at the end, at the beginning and in the middle. */
const FORMS = new Map();
let code = 0xfe80;
for (const letter of LETTERS) {
	const count = letter === 'ء' ? 1 : LAST.includes(letter) ? 2 : 4;
	FORMS.set(
		letter,
		Array.from({ length: count }, () => String.fromCharCode(code++))
	);
}
/** A lam and an alef are always written as one: alone, or joined to the letter before. */
const LAM_ALEF = { آ: ['ﻵ', 'ﻶ'], أ: ['ﻷ', 'ﻸ'], إ: ['ﻹ', 'ﻺ'], ا: ['ﻻ', 'ﻼ'] };

/** Vowel marks and the stretching line, which the signs do without. */
const MARKS = /[\u0640\u064b-\u065f\u0670]/g;

/** The letter that a form stands for when the letter is alone. */
export const ALONE = new Map([...FORMS].map(([letter, [alone]]) => [alone, letter]));

/** The text, still in reading order, with its letters joined. */
export function joined(text) {
	const letters = [...text.replace(MARKS, '')];
	let result = '';
	/** the previous letter reaches out to this one */
	let held = false;
	for (let i = 0; i < letters.length; i++) {
		const pair = letters[i] === 'ل' && LAM_ALEF[letters[i + 1]];
		const forms = pair || FORMS.get(letters[i]) || [letters[i]];
		const reaches = forms.length === 4 && FORMS.get(letters[i + 1])?.length > 1;
		result += forms[(held ? 1 : 0) + (reaches ? 2 : 0)];
		held = reaches;
		if (pair) i++;
	}
	return result;
}
