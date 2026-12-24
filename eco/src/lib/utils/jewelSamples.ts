import type { JewelryComponent, JewelryTemplate, TemplatePosition } from '$lib/types/jewelry';
import { withAll, withLetters } from './jewelLayout';

/**
 * The bracelet the landing page plays with before anything of the catalogue is loaded.
 * The names are those of the catalogue, so that the designer can go on with the same beads.
 */
const bead = (
	name: string,
	material: string,
	color: string,
	drawn: string,
	diameter = 0.8
): JewelryComponent => ({
	id: `sample ${name}`,
	name,
	type: 'bead',
	color,
	material,
	image: '',
	svgElement: `<circle cx="10" cy="10" r="8" fill="${drawn}"/>`,
	price: 0,
	compatibleSizes: ['small', 'medium'],
	isActive: true,
	diameter
});

export const SAMPLE_BEADS = [
	bead('חרוז פנינה לבנה', 'פנינה מלאכותית', 'לבן', '#F8F8FF'),
	bead('חרוז קריסטל ורוד', 'קריסטל', 'ורוד', '#FF69B4'),
	bead('חרוז זהב קלאסי', 'מתכת מצופה זהב', 'זהב', '#FFD700'),
	bead('חרוז קריסטל כחול', 'קריסטל', 'כחול', '#4169E1'),
	bead('חרוז כסף קלאסי', 'מתכת מצופה כסף', 'כסף', '#C0C0C0'),
	bead('חרוז עץ טבעי', 'עץ טבעי', 'חום', '#8B4513')
];

/** Capitals and small letters, and the five that change at the end of a word, share a bead. */
const FINALS: Record<string, string> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
export const beadLetter = (letter: string) => FINALS[letter] ?? letter.toLowerCase();

export const sampleLetter = (letter: string): JewelryComponent => ({
	...bead(`${beadLetter(letter)}-letter`, 'מתכת מצופה זהב', 'זהב', '#FFD700', 0.7),
	isLetterBead: true,
	letterValue: beadLetter(letter)
});

const position = (id: string, x: number, y: number, type: TemplatePosition['type']) => ({
	id,
	x,
	y,
	type,
	size: 'medium' as const,
	required: false
});

export const SAMPLE_BRACELET: JewelryTemplate = {
	id: 'sample',
	name: 'צמיד עם שם',
	category: 'bracelet',
	previewImage: '',
	svgTemplate: '',
	basePrice: 0,
	isActive: true,
	isBracelet: true,
	positions: [
		position('clasp_right_charm', 290, 90, 'charm'),
		...Array.from({ length: 18 }, (_, i) => position(`bead_${i + 1}`, 0, 0, 'bead')),
		position('clasp_left_charm', 210, 90, 'charm'),
		position('pendant_center', 250, 415, 'pendant')
	]
};

/** The name on the bracelet until the visitor writes another one: Barbi's own */
export const SAMPLE_NAME = 'ברכה';
/** What the sign in the atelier says */
export const SAMPLE_SIGN = 'התכשיט שלך';

const LETTER = /[א-תa-z]/i;
/** The part of a text that can be strung: only these letters have beads. */
export const lettersOf = (text: string) =>
	[...text].filter((letter) => LETTER.test(letter) || letter === ' ').join('');

/** Names are read from the left when most of their letters are English. */
export const readsFromLeft = (text: string) =>
	(text.match(/[a-z]/gi) ?? []).length > (text.match(/[א-ת]/g) ?? []).length;

/** The sample bracelet full of one kind of bead, with a name in the middle */
export function sampleDesign(text: string, bead: JewelryComponent, wrist = 17) {
	const letters = [...lettersOf(text).trim()].map((letter) =>
		letter === ' ' ? null : sampleLetter(letter)
	);
	const named = withLetters(SAMPLE_BRACELET, new Map(), wrist, letters, readsFromLeft(text));
	return {
		template: SAMPLE_BRACELET,
		placed: withAll(SAMPLE_BRACELET, named, wrist, bead),
		wrist
	};
}
