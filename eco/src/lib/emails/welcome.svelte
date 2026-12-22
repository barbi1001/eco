<script module>
	import { whatsapp } from '$lib/comonents/shop/shop.js';

	/** @typedef {{ name?: string, items: { name: string, price: number, quantity: number }[] }} Order */

	/** A piece without a price is priced together with Barbi, as in the order form. */
	const money = (sum) => (sum ? `₪${sum.toLocaleString('he-IL')}` : 'בתיאום');
	const totalOf = (items) => items.reduce((sum, { price, quantity }) => sum + price * quantity, 0);
	const greeting = (name) =>
		`${name ? `תודה, ${name}.` : 'תודה!'} ברבי תיצור איתך קשר בטלפון לתיאום הפרטים.`;
	const PAYMENT = 'אין תשלום באתר. מתאמים הכול ישירות עם ברבי.';
	const REASON = 'המייל נשלח כי הכתובת הזו נכתבה בהזמנה באתר BarB. אם לא הזמנת, אפשר להתעלם ממנו.';
	const chatAbout = (items) => {
		const list = items.map(({ name, quantity }) => name + (quantity > 1 ? ` (${quantity})` : ''));
		return whatsapp(`הזמנתי באתר ${list.join(', ')} ואשמח לתאם איתך את הפרטים`);
	};

	/**
	 * The same email for programs that show only text.
	 * @param {Order} order
	 */
	export const plainText = ({ name = '', items }) =>
		[
			'ההזמנה אצל ברבי!',
			'',
			greeting(name),
			'',
			...items.map(
				({ name, price, quantity }) =>
					`• ${name}, כמות: ${quantity}, מחיר: ${money(price * quantity)}`
			),
			`סך הכול: ${money(totalOf(items))}`,
			'',
			PAYMENT,
			`לתאם פרטים בוואטסאפ: ${chatAbout(items)}`,
			'',
			REASON
		].join('\n');
</script>

<script>
	/** The email that confirms an order: what was ordered, and the sum. */
	import Letter, { paragraph } from './Letter.svelte';

	/** @type {Order} */
	let { name = '', items } = $props();

	const font = "font-family:Heebo,'Segoe UI',Arial,sans-serif;";
	const heading = `${font}padding:0 0 6px;font-size:14px;font-weight:600;color:#8a3a5c;`;
	const cell = `${font}padding:11px 0;border-top:1px solid #ecd3a0;font-size:17px;line-height:1.4;color:#5c0a30;vertical-align:top;`;
	const sum = `${font}padding:12px 14px;background-color:#ffeaf1;font-weight:700;color:#6e0f3a;`;
</script>

<Letter
	title="ההזמנה שלך אצל ברבי התקבלה"
	preview="ההזמנה התקבלה, וברבי תיצור איתך קשר לתיאום הפרטים."
	heading="ההזמנה אצל ברבי!"
	greeting={greeting(name)}
	chat={chatAbout(items)}
	reason={REASON}
>
	<table
		dir="rtl"
		width="100%"
		cellpadding="0"
		cellspacing="0"
		border="0"
		style="direction:rtl;margin:22px 0 0;"
	>
		<thead>
			<tr>
				<th scope="col" align="right" style="{heading}text-align:right;"> תכשיט </th>
				<th scope="col" align="center" width="64" style="{heading}text-align:center;"> כמות </th>
				<th scope="col" align="left" width="90" style="{heading}text-align:left;"> מחיר </th>
			</tr>
		</thead>
		<tbody>
			{#each items as { name: piece, price, quantity }}
				<tr>
					<td align="right" style="{cell}text-align:right;">{piece}</td>
					<td align="center" style="{cell}text-align:center;">{quantity}</td>
					<td align="left" style="{cell}text-align:left;white-space:nowrap;">
						{money(price * quantity)}
					</td>
				</tr>
			{/each}
		</tbody>
	</table>

	<table
		role="presentation"
		dir="rtl"
		width="100%"
		cellpadding="0"
		cellspacing="0"
		border="0"
		style="direction:rtl;margin:0 0 20px;border:1px solid #d9ae4e;border-radius:12px;border-collapse:separate;overflow:hidden;"
	>
		<tbody>
			<tr>
				<td align="right" style="{sum}font-size:17px;text-align:right;"> סך הכול </td>
				<td
					align="left"
					style="{sum}font-size:24px;line-height:1.2;text-align:left;white-space:nowrap;"
				>
					{money(totalOf(items))}
				</td>
			</tr>
		</tbody>
	</table>

	<p style={paragraph}>{PAYMENT}</p>
</Letter>
