<script>
	/** The order form: what is in the cart, and where to send it. */
	import { cart } from '$lib/stores/cart.js';
	import { post, whatsapp } from './shop.js';
	import BoothForm from './BoothForm.svelte';

	/** @type {{ onclose: () => void }} */
	let { onclose } = $props();

	let booth = $state();
	/** what was ordered, once the order has arrived */
	let ordered = $state.raw([]);

	const money = (sum) => (sum ? `₪${sum.toLocaleString('he-IL')}` : 'בתיאום');
	const totalOf = (items) =>
		items.reduce((sum, { price, quantity }) => sum + (Number(price) || 0) * quantity, 0);
	const listOf = (items) =>
		items
			.map(({ name, quantity }) => name.trim() + (quantity > 1 ? ` (${quantity})` : ''))
			.join(', ');

	function change(id, step) {
		$cart = $cart
			.map((item) => (item.id === id ? { ...item, quantity: item.quantity + step } : item))
			.filter((item) => item.quantity > 0);
		if (!$cart.length) booth.close();
	}

	async function send(contact) {
		const order = $cart;
		const items = order.map(({ id, quantity }) => ({ id, quantity }));
		const { mail } = await post('/api/order', { ...contact, items });
		ordered = order;
		$cart = [];
		return mail && contact.email ? { name: contact.name, email: contact.email, items } : null;
	}
</script>

<BoothForm
	bind:this={booth}
	{onclose}
	pieces={$cart.map(({ id, name, image, price, quantity }) => ({
		id,
		name: name.trim(),
		image,
		quantity,
		price: money(price * quantity),
		removable: true
	}))}
	onchange={change}
	piecesLabel="מה בהזמנה"
	title="לאן לשלוח?"
	lead="אין תשלום באתר. אחרי השליחה מתאמים הכול ישירות עם ברבי."
	fields={['name', 'phone', 'city', 'street', 'email']}
	notes={{ key: 'teur', placeholder: 'למשל: מידה, צבע הפנינים' }}
	total={money(totalOf($cart))}
	action={{ send: 'לשליחת ההזמנה', sending: 'ההזמנה נשלחת…' }}
	{send}
	failure={{
		title: 'ההזמנה לא נשלחה.',
		text: 'אם זה חוזר על עצמו, ברבי תקבל את ההזמנה גם בוואטסאפ.',
		chat: 'להזמין בוואטסאפ',
		href: whatsapp(`רציתי להזמין באתר ${listOf($cart)} וההזמנה לא נשלחה. אפשר להזמין כאן?`)
	}}
	thanks={{
		title: 'ההזמנה אצל ברבי!',
		next: 'לתיאום הפרטים.',
		receipt: ordered.map(({ name, price, quantity }) => [
			`${name.trim()}${quantity > 1 ? ` × ${quantity}` : ''}`,
			money(price * quantity)
		]),
		total: ordered.length > 1 ? money(totalOf(ordered)) : undefined,
		back: 'חזרה לתכשיט',
		href: whatsapp(`הזמנתי באתר ${listOf(ordered)} ואשמח לתאם איתך את הפרטים`)
	}}
/>
