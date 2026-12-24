/**
 * The texts of the site in Hebrew. `en.js` and `ar.js` have the same shape; a text that is
 * missing there is shown from here.
 */
export default {
	/** opens every message to Barbi in WhatsApp */
	hello: 'היי ברבי',
	languages: 'שפת האתר',

	/** Names from the shop's catalogue that Strapi has no translation of yet. */
	catalogue: {},

	home: {
		seo: {
			title: 'BarB | עיצוב אישי ואומנות בטבריה – סדנאות תכשיטים בצפון ישראל',
			description:
				'ברבי עיצובים – סטודיו לעיצוב אישי ואומנות בטבריה, צפון ישראל. סדנאות עיצוב תכשיטים בהתאמה אישית עם נוף מרהיב לכינרת. גלי את עולם האומנות והיצירה.',
			imageAlt: 'ברבי עיצובים – עיצוב אישי ואומנות בטבריה, צפון ישראל'
		},
		title: 'עיצוב אישי ואומנות בטבריה',
		workshops: { name: 'סדנאות', enter: 'כניסה לסדנאות' },
		design: { name: 'צרי עיצוב משלך', enter: 'צרי עיצוב משלך' },
		enter: (category) => `כניסה ל${category}`,
		open: 'לפתוח את החנות',
		close: 'לסגור את הדלתות',
		handles: 'ידיות הפפיונים, לפתיחת הדלתות',
		previous: 'לקטגוריה הקודמת',
		next: 'לקטגוריה הבאה',
		count: (number, all) => `${number} מתוך ${all}`,
		closedAlt:
			'חזית הבוטיק של ברבי: פפיון ענק עם האות B ושובל פנינים, גגון פסים ושתי דלתות עם ידיות פפיון',
		openAlt: 'דלתות הבוטיק פתוחות, ובפנים כתר על במת פנינים',
		chat: 'לכתוב לברבי בוואטסאפ',
		message: 'אשמח לקבוע איתך פגישה ליצירת תכשיט בעיצוב אישי'
	}
};
