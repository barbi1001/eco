<script lang="ts">
	/** The order form of the shop, for a jewel that was designed here. */
	import type { DesignConfiguration, JewelryTemplate } from '$lib/types/jewelry';
	import { post, whatsapp } from '$lib/comonents/shop/shop.js';
	import BoothForm from '$lib/comonents/shop/BoothForm.svelte';
	import type { Line } from './receipt';

	let {
		template,
		lines,
		configuration,
		wrist,
		name,
		total,
		picture,
		onsent,
		onclose
	}: {
		template: JewelryTemplate;
		lines: Line[];
		configuration: DesignConfiguration;
		/** in centimetres, for a bracelet */
		wrist?: number;
		name: string;
		total: number;
		/** a data URL, which may still be on its way */
		picture: Promise<string>;
		onsent: () => void;
		onclose: () => void;
	} = $props();

	let image = $state('');
	$effect(() => {
		picture.then((url) => (image = url));
	});

	const money = (sum: number) => `₪${sum.toLocaleString('he-IL')}`;
	const detail = $derived(
		[wrist && `היקף יד ${wrist} ס"מ`, name.trim() && `עם הכיתוב ${name.trim()}`]
			.filter(Boolean)
			.join(', ')
	);
	const described = $derived([template.name, detail].filter(Boolean).join(', '));

	interface Contact {
		name: string;
		phone: string;
		email: string;
		city: string;
		street: string;
		notes: string;
	}
	async function send(contact: Contact) {
		await post('/api/jewelry-order', {
			customerName: contact.name,
			customerPhone: contact.phone,
			customerEmail: contact.email,
			customerMessage: contact.notes,
			city: contact.city,
			street: contact.street,
			designConfiguration: configuration,
			templateName: template.name,
			pieces: lines.map(({ name, count }) => (count > 1 ? `${name} × ${count}` : name)),
			totalPrice: total,
			previewImageBlob: await picture,
			wristCircumference: wrist,
			customText: name.trim()
		});
		onsent();
		return null;
	}
</script>

<BoothForm
	{onclose}
	pieces={[
		{ id: template.id, name: template.name, image, whole: true, detail, price: money(total) }
	]}
	piecesLabel="התכשיט שעיצבת"
	title="לאן לשלוח?"
	lead="אין תשלום באתר. אחרי השליחה מתאמים הכול ישירות עם ברבי."
	fields={['name', 'phone', 'city', 'street', 'email']}
	notes={{ key: 'design', placeholder: 'למשל: זו מתנה, או עד מתי צריך' }}
	total={money(total)}
	action={{ send: 'לשליחת ההזמנה', sending: 'ההזמנה נשלחת…' }}
	{send}
	failure={{
		title: 'ההזמנה לא נשלחה.',
		text: 'גם העיצוב שמור. אם זה חוזר על עצמו, אפשר לשמור את התמונה שלו ולשלוח לברבי בוואטסאפ.',
		chat: 'להזמין בוואטסאפ',
		href: whatsapp(`עיצבתי באתר תכשיט (${described}) וההזמנה לא נשלחה. אפשר להזמין כאן?`)
	}}
	thanks={{
		title: 'העיצוב אצל ברבי!',
		next: 'לתיאום הפרטים, ואז היא מתחילה להכין אותו.',
		receipt: [[template.name, money(total)]],
		back: 'לעצב עוד תכשיט',
		href: whatsapp(`הזמנתי באתר תכשיט שעיצבתי (${described}) ואשמח לתאם איתך את הפרטים`)
	}}
/>
