/** @type {typeof import('./he.js').default} */
export default {
	hello: 'Hi Barbi',
	languages: 'Site language',

	catalogue: {
		תכשיטים: 'Jewelry'
	},

	home: {
		seo: {
			title: 'BarB | Personal design and art in Tiberias – jewelry workshops in northern Israel',
			description:
				'Barbi Designs is a personal design and art studio in Tiberias, northern Israel. Handmade custom jewelry, and jewelry design workshops overlooking the Sea of Galilee.',
			imageAlt: 'Barbi Designs – personal design and art in Tiberias, northern Israel'
		},
		title: 'Design & art in Tiberias',
		workshops: { name: 'Workshops', enter: 'See the workshops' },
		design: { name: 'Design your own', enter: 'Design yours' },
		enter: (category) => `Browse ${category}`,
		open: 'Open the shop',
		close: 'Close the doors',
		handles: 'The bow handles, to open the doors',
		previous: 'Previous category',
		next: 'Next category',
		count: (number, all) => `${number} of ${all}`,
		closedAlt:
			"Barbi's boutique from outside: a giant bow with the letter B and strings of pearls, a striped awning, and two doors with bow handles",
		openAlt: 'The boutique doors are open, with a crown on a pearl stand inside',
		chat: 'Message Barbi on WhatsApp',
		message: "I'd love to set up a meeting to create a custom piece of jewelry"
	}
};
