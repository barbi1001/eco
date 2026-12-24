/** What the browser remembers for the jewelry designer. */

/** The design that is being made, which the designer saves as it goes */
export const SAVED_DESIGN = 'jewelry-designer-state';
export const SAVED_FOR_HOURS = 24;

/** Whether a design with something on it is waiting in the designer */
export function hasSavedDesign(): boolean {
	try {
		const { timestamp, designState } = JSON.parse(localStorage.getItem(SAVED_DESIGN) ?? '{}');
		const age = Date.now() - new Date(timestamp).getTime();
		return age < SAVED_FOR_HOURS * 3_600_000 && designState?.selectedComponents?.length > 0;
	} catch {
		return false;
	}
}

/** What was strung on the landing page goes on to the designer, once. */
const WISH = 'jewelry-wish';

export interface Wish {
	/** the name on the bracelet */
	text: string;
	/** the name of the beads around it, as in the catalogue */
	bead: string;
}

export function leaveWish(wish: Wish) {
	try {
		sessionStorage.setItem(WISH, JSON.stringify(wish));
	} catch {
		// Without storage the designer simply opens empty.
	}
}

export function takeWish(): Wish | null {
	try {
		const wish = JSON.parse(sessionStorage.getItem(WISH) ?? 'null');
		sessionStorage.removeItem(WISH);
		return wish && typeof wish.text === 'string' && typeof wish.bead === 'string' ? wish : null;
	} catch {
		return null;
	}
}
