<script module>
	import { whatsapp } from '$lib/comonents/shop/shop.js';
	import { WORKSHOP, placesFor } from '$lib/data/workshop.js';

	/** @typedef {{ name?: string, people: number }} Registration */

	const HEADING = 'ההרשמה אצל ברבי!';
	const greeting = (name) =>
		`${name ? `תודה, ${name}.` : 'תודה!'} ברבי תיצור איתך קשר בטלפון כדי לקבוע מועד.`;
	const PAYMENT = 'אין תשלום באתר. מתאמים הכול ישירות עם ברבי.';
	const REASON =
		'המייל נשלח כי הכתובת הזו נכתבה בהרשמה לסדנה באתר BarB. אם לא נרשמת, אפשר להתעלם ממנו.';
	const CHAT = whatsapp(`נרשמתי באתר ל${WORKSHOP} ואשמח לתאם איתך מועד`);
	const summary = (people) => `${WORKSHOP}, ${placesFor(people)}`;

	/**
	 * The same email for programs that show only text.
	 * @param {Registration} registration
	 */
	export const plainText = ({ name = '', people }) =>
		[
			HEADING,
			'',
			greeting(name),
			'',
			`• ${summary(people)}`,
			'',
			PAYMENT,
			`לתאם פרטים בוואטסאפ: ${CHAT}`,
			'',
			REASON
		].join('\n');
</script>

<script>
	/** The email that confirms a registration for a workshop. */
	import Letter, { paragraph } from './Letter.svelte';

	/** @type {Registration} */
	let { name = '', people } = $props();
</script>

<Letter
	title="ההרשמה שלך לסדנה אצל ברבי התקבלה"
	preview="ההרשמה לסדנה התקבלה, וברבי תיצור איתך קשר כדי לקבוע מועד."
	heading={HEADING}
	greeting={greeting(name)}
	chat={CHAT}
	reason={REASON}
>
	<p style="{paragraph}font-weight:700;">{summary(people)}</p>
	<p style={paragraph}>{PAYMENT}</p>
</Letter>
