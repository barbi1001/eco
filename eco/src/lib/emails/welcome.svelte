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
	/**
	 * The email that confirms an order, in the pink and gold of the boutique.
	 *
	 * Mail programs drop style sheets, and some drop `<html>` as well, so every element
	 * carries its own style and the direction is repeated on the tables.
	 */
	import { Head, Html, Preview } from 'svelty-email';

	/** @type {Order} */
	let { name = '', items } = $props();

	const font = "font-family:Heebo,'Segoe UI',Arial,sans-serif;";
	const paragraph = `${font}margin:0 0 16px;font-size:17px;line-height:1.55;color:#5c0a30;`;
	const heading = `${font}padding:0 0 6px;font-size:14px;font-weight:600;color:#8a3a5c;`;
	const cell = `${font}padding:11px 0;border-top:1px solid #ecd3a0;font-size:17px;line-height:1.4;color:#5c0a30;vertical-align:top;`;
	const sum = `${font}padding:12px 14px;background-color:#ffeaf1;font-weight:700;color:#6e0f3a;`;
</script>

<Html lang="he" dir="rtl">
	<Head>
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<meta name="color-scheme" content="light" />
		<title>ההזמנה שלך אצל ברבי התקבלה</title>
	</Head>
	<body style="margin:0;padding:0;background-color:#ffd9e6;">
		<Preview preview="ההזמנה התקבלה, וברבי תיצור איתך קשר לתיאום הפרטים." />
		<table
			role="presentation"
			dir="rtl"
			width="100%"
			cellpadding="0"
			cellspacing="0"
			border="0"
			style="direction:rtl;background-color:#ffd9e6;"
		>
			<tbody>
				<tr>
					<td align="center" style="padding:28px 12px;">
						<table
							role="presentation"
							dir="rtl"
							width="100%"
							cellpadding="0"
							cellspacing="0"
							border="0"
							style="direction:rtl;max-width:540px;border:2px solid #d9ae4e;border-radius:18px;border-collapse:separate;overflow:hidden;background-color:#fff8fb;"
						>
							<tbody>
								<tr>
									<td
										align="center"
										style="padding:24px 20px 20px;background-color:#c2185b;background-image:linear-gradient(180deg,#d52474,#aa1f5d);border-bottom:2px solid #d9ae4e;"
									>
										<div
											dir="ltr"
											style="font-family:Georgia,'Times New Roman',serif;font-size:42px;font-weight:700;line-height:1;letter-spacing:2px;color:#f8dc8c;"
										>
											BarB
										</div>
										<div
											style="{font}padding-top:8px;font-size:15px;line-height:1.3;color:#fff6d5;"
										>
											עיצוב אישי ואומנות
										</div>
									</td>
								</tr>
								<tr>
									<td align="right" style="padding:26px 24px 28px;text-align:right;">
										<h1
											style="{font}margin:0 0 10px;font-size:28px;font-weight:700;line-height:1.25;color:#6e0f3a;"
										>
											ההזמנה אצל ברבי!
										</h1>
										<p style={paragraph}>{greeting(name)}</p>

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
													<th scope="col" align="right" style="{heading}text-align:right;">
														תכשיט
													</th>
													<th
														scope="col"
														align="center"
														width="64"
														style="{heading}text-align:center;"
													>
														כמות
													</th>
													<th scope="col" align="left" width="90" style="{heading}text-align:left;">
														מחיר
													</th>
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
													<td align="right" style="{sum}font-size:17px;text-align:right;">
														סך הכול
													</td>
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

										<table
											role="presentation"
											align="center"
											cellpadding="0"
											cellspacing="0"
											border="0"
											style="margin:22px auto 0;"
										>
											<tbody>
												<tr>
													<td
														align="center"
														bgcolor="#f3dc8c"
														style="border:2px solid #bf953f;border-radius:999px;background-color:#f3dc8c;background-image:linear-gradient(180deg,#fcf6ba,#f3dc8c 55%,#e2be5b);"
													>
														<a
															href={chatAbout(items)}
															target="_blank"
															rel="noopener noreferrer"
															style="{font}display:inline-block;padding:13px 28px;font-size:18px;font-weight:700;line-height:1.2;color:#6e0f3a;text-decoration:none;"
														>
															לתאם פרטים בוואטסאפ
														</a>
													</td>
												</tr>
											</tbody>
										</table>
									</td>
								</tr>
							</tbody>
						</table>
						<p
							style="{font}max-width:480px;margin:18px auto 0;font-size:13px;line-height:1.5;text-align:center;color:#7a2a4c;"
						>
							{REASON}
						</p>
					</td>
				</tr>
			</tbody>
		</table>
	</body>
</Html>
