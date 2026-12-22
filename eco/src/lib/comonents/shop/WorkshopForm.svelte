<script>
	/** The order form, for a place in the workshop: how many are coming, and whom to call. */
	import { MOST_PEOPLE, WORKSHOP, placesFor } from '$lib/data/workshop.js';
	import crown from '$lib/img/shop/more-crown.webp';
	import { post, whatsapp } from './shop.js';
	import BoothForm from './BoothForm.svelte';

	/** @type {{ onclose: () => void }} */
	let { onclose } = $props();

	let people = $state(1);

	const change = (_, step) => (people = Math.min(MOST_PEOPLE, Math.max(1, people + step)));

	async function send(contact) {
		const { mail } = await post('/api/sadna', { ...contact, people });
		return mail && contact.email ? { name: contact.name, email: contact.email, people } : null;
	}
</script>

<BoothForm
	{onclose}
	pieces={[
		{
			id: 'sadna',
			name: WORKSHOP,
			image: crown,
			quantity: people,
			question: 'כמה תהיו?'
		}
	]}
	onchange={change}
	piecesLabel="הסדנה"
	title="איך לחזור אלייך?"
	lead="אין תשלום באתר. אחרי השליחה ברבי מתקשרת, וקובעות יחד מועד."
	fields={['name', 'phone', 'email']}
	notes={{ key: 'sadna', placeholder: 'למשל: מתי נוח לך, תכשיט לתיקון או רעיון לתכשיט חדש' }}
	action={{ send: 'לשליחת ההרשמה', sending: 'ההרשמה נשלחת…' }}
	{send}
	failure={{
		title: 'ההרשמה לא נשלחה.',
		text: 'אם זה חוזר על עצמו, אפשר להירשם גם בוואטסאפ.',
		chat: 'להירשם בוואטסאפ',
		href: whatsapp(`רציתי להירשם באתר ל${WORKSHOP} וההרשמה לא נשלחה. אפשר להירשם כאן?`)
	}}
	thanks={{
		title: 'ההרשמה אצל ברבי!',
		next: 'כדי לקבוע מועד.',
		receipt: [[WORKSHOP, placesFor(people)]],
		back: 'חזרה לסדנאות',
		href: whatsapp(`נרשמתי באתר ל${WORKSHOP} ואשמח לתאם איתך מועד`)
	}}
/>
