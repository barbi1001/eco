<script>
	/**
	 * The order form: a booth of the boutique that rises in front of the page. It shows what
	 * is in the cart, asks where to send it, sends the order to Strapi and says thank you.
	 * It opens when it is mounted. What was filled in stays in the `address` store, so
	 * closing it loses nothing.
	 */
	import { onMount, tick } from 'svelte';
	import { PUBLIC_STRAPI_URL } from '$lib/config/strapi';
	import { cart, address } from '$lib/stores/cart.js';
	import { whatsapp } from './shop.js';
	import './controls.css';
	import CityField from './CityField.svelte';
	import WhatsappIcon from './WhatsappIcon.svelte';
	import roofWide from '$lib/img/shop/order-roof-wide.webp';
	import roofTall from '$lib/img/shop/order-roof-tall.webp';
	import balloon from '$lib/img/shop/order-heart.webp';

	/**
	 * @typedef {{ name: string, phone: string, email: string, total: number, cart: string[],
	 *   items: { id: number, quantity: number }[] }} Order
	 * @type {{ onclose: () => void, onordered?: (order: Order) => Promise<boolean> }}
	 *   `onordered` is called once the shop has the order, and tells whether a confirmation
	 *   was sent by email
	 */
	let { onclose, onordered } = $props();

	const PATIENCE_MS = 30_000;

	let dialog = $state();
	let form = $state();
	let failure = $state();
	let thanks = $state();
	/** the field that is being filled in: it is not judged before it is left */
	let focused = $state('');
	let tried = $state(false);
	let sending = $state(false);
	let failed = $state(false);
	/** what was ordered, once the order has arrived */
	let sent = $state.raw(null);
	/** the confirmation email is on its way: only then does the thank-you mention it */
	let mailed = $state(false);

	const money = (sum) => (sum ? `₪${sum.toLocaleString('he-IL')}` : 'בתיאום');
	const totalOf = (items) =>
		items.reduce((sum, { price, quantity }) => sum + (Number(price) || 0) * quantity, 0);
	const listOf = (items) =>
		items
			.map(({ name, quantity }) => name.trim() + (quantity > 1 ? ` (${quantity})` : ''))
			.join(', ');
	const total = $derived(totalOf($cart));

	/** What is still wrong with each field, in words; empty when it is fine. */
	const problems = $derived({
		name: $address.name.trim() ? '' : 'איך קוראים לך?',
		phone: phoneProblem($address.phone),
		city: $address.city.trim() ? '' : 'לאיזה יישוב לשלוח?',
		street: $address.street.trim() ? '' : 'מה הרחוב ומספר הבית?',
		email:
			!$address.email.trim() || /^\S+@\S+\.\S{2,}$/.test($address.email.trim())
				? ''
				: 'הכתובת לא נראית שלמה. לדוגמה: name@gmail.com'
	});
	function phoneProblem(phone) {
		if (!phone.trim()) return 'לאיזה מספר להתקשר כדי לתאם?';
		const digits = phone.replace(/\D/g, '').length;
		return digits >= 9 && digits <= 15 && /^[\d\s()+.-]+$/.test(phone.trim())
			? ''
			: 'המספר לא נראה שלם. לדוגמה: 050-1234567';
	}
	const wrong = (key) =>
		Boolean(problems[key] && (tried || ($address[key].trim() && focused !== key)));
	const good = (key) => Boolean($address[key].trim() && !problems[key] && focused !== key);

	/** Everything that is one line of text; the city and the notes have their own controls. */
	const LINES = {
		name: {
			label: 'שם ושם משפחה',
			input: { type: 'text', autocomplete: 'name', enterkeyhint: 'next', 'aria-required': true }
		},
		phone: {
			label: 'טלפון נייד',
			input: {
				type: 'tel',
				autocomplete: 'tel',
				enterkeyhint: 'next',
				'aria-required': true,
				dir: 'ltr'
			}
		},
		street: {
			label: 'רחוב ומספר בית',
			input: {
				type: 'text',
				autocomplete: 'street-address',
				enterkeyhint: 'next',
				'aria-required': true
			}
		},
		email: {
			label: 'מייל',
			optional: true,
			input: { type: 'email', autocomplete: 'email', enterkeyhint: 'next', dir: 'ltr' }
		}
	};

	onMount(() => {
		dialog.showModal();
		dialog.focus(); // and not its first button, which would light up

		// The page behind stays where it is. Its scrollbar, if it takes up room, keeps its
		// place, so that the 3D scene does not jump.
		const page = document.documentElement;
		const before = page.style.cssText;
		if (window.innerWidth > page.clientWidth) page.style.scrollbarGutter = 'stable';
		page.style.overflow = 'hidden';
		return () => (page.style.cssText = before);
	});

	function change(id, step) {
		$cart = $cart
			.map((item) => (item.id === id ? { ...item, quantity: item.quantity + step } : item))
			.filter((item) => item.quantity > 0);
		if (!$cart.length) dialog.close();
	}

	async function send(event) {
		event.preventDefault();
		if (sending) return;
		tried = true;
		failed = false;
		if (Object.values(problems).some(Boolean)) {
			await tick();
			form.querySelector('[aria-invalid="true"]')?.focus();
			return;
		}
		sending = true;
		const items = $cart;
		const contact = {
			name: $address.name.trim(),
			phone: $address.phone.trim(),
			email: $address.email.trim()
		};
		try {
			const response = await fetch(`${PUBLIC_STRAPI_URL}/api/hazmanas`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				signal: AbortSignal.timeout(PATIENCE_MS),
				body: JSON.stringify({
					data: {
						customer: contact.name,
						email: contact.email,
						phone: contact.phone,
						heaarot: $address.teur.trim(),
						street: $address.street.trim(),
						city: $address.city.trim(),
						order: items.map(({ id, quantity }) => ({ item: id, camut: quantity }))
					}
				})
			});
			if (!response.ok) throw new Error(`Strapi answered ${response.status}`);
		} catch (error) {
			console.error('The order was not sent', error);
			sending = false;
			failed = true;
			await tick();
			failure.scrollIntoView({ block: 'nearest' });
			return;
		}
		sending = false;
		sent = { ...contact, items, total: totalOf(items) };
		$cart = [];
		$address.teur = '';
		onordered?.({
			...contact,
			total: sent.total,
			cart: items.map(({ name }) => name),
			items: items.map(({ id, quantity }) => ({ id, quantity }))
		}).then((done) => (mailed = done));
		await tick();
		dialog.scrollTo(0, 0);
		thanks.focus();
	}
</script>

<!-- The keyboard closes a dialog with Escape -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
	bind:this={dialog}
	class="booth-dialog shop"
	tabindex="-1"
	aria-labelledby="order-title"
	{onclose}
	onclick={(event) => event.target === dialog && dialog.close()}
>
	<div class="booth" class:small={sent}>
		<button type="button" class="close" onclick={() => dialog.close()} aria-label="סגירה">
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
		</button>
		<picture class="roof">
			{#if !sent}
				<source media="(min-width: 800px)" srcset={roofWide} width="1960" height="414" />
			{/if}
			<img src={roofTall} alt="" width="1080" height="431" />
		</picture>

		{#if sent}
			<div class="frame">
				<div class="wall thanks">
					<img class="balloon" src={balloon} alt="" width="420" height="688" />
					<div class="ticket">
						<h2 id="order-title" class="shop-title" tabindex="-1" bind:this={thanks}>
							ההזמנה אצל ברבי!
						</h2>
						<p>
							תודה, {sent.name}. ברבי תיצור איתך קשר בטלפון
							<bdi dir="ltr">{sent.phone}</bdi> לתיאום הפרטים.
						</p>
						<div class="pearls" aria-hidden="true"></div>
						<ul class="receipt">
							{#each sent.items as { id, name, price, quantity } (id)}
								<li>
									<span>{name.trim()}{quantity > 1 ? ` × ${quantity}` : ''}</span>
									<span>{money(price * quantity)}</span>
								</li>
							{/each}
							{#if sent.items.length > 1}
								<li><strong>סך הכול</strong> <strong>{money(sent.total)}</strong></li>
							{/if}
						</ul>
						<button type="button" class="shop-gold" onclick={() => dialog.close()}>
							חזרה לתכשיט
						</button>
						<a
							class="chat"
							href={whatsapp(`הזמנתי באתר ${listOf(sent.items)} ואשמח לתאם איתך את הפרטים`)}
							target="_blank"
							rel="noopener noreferrer"
						>
							<WhatsappIcon /> לתאם פרטים בוואטסאפ
						</a>
						{#if sent.email}
							<p class="mailed" role="status">
								{#if mailed}אישור נשלח אל <bdi dir="ltr">{sent.email}</bdi>{/if}
							</p>
						{/if}
					</div>
				</div>
			</div>
		{:else}
			<div class="frame">
				<section class="wall" aria-label="מה בהזמנה">
					<ul class="basket" class:single={$cart.length === 1}>
						{#each $cart as { id, name, image, price, quantity } (id)}
							<li>
								{#if image}<div class="photo"><img src={image} alt="" /></div>{/if}
								<div class="ticket">
									<h3 class="shop-title">{name.trim()}</h3>
									<div class="row">
										<div class="stepper" role="group" aria-label="כמות: {name.trim()}">
											<button type="button" onclick={() => change(id, 1)} aria-label="עוד אחד">
												<svg viewBox="0 0 24 24" aria-hidden="true"
													><path d="M5 12h14M12 5v14" /></svg
												>
											</button>
											<span role="status">{quantity}</span>
											<button
												type="button"
												onclick={() => change(id, -1)}
												aria-label={quantity > 1 ? 'אחד פחות' : 'להסיר מההזמנה'}
											>
												<svg viewBox="0 0 24 24" aria-hidden="true">
													{#if quantity > 1}
														<path d="M5 12h14" />
													{:else}
														<path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5" />
													{/if}
												</svg>
											</button>
										</div>
										<span class="price">{money(price * quantity)}</span>
									</div>
								</div>
							</li>
						{/each}
					</ul>
				</section>

				<form
					bind:this={form}
					class="paper"
					novalidate
					onsubmit={send}
					onfocusin={(event) => (focused = event.target.name)}
					onfocusout={() => (focused = '')}
				>
					<h2 id="order-title" class="shop-title">לאן לשלוח?</h2>
					<p class="lead">אין תשלום באתר. אחרי השליחה מתאמים הכול ישירות עם ברבי.</p>
					<div class="pearls" aria-hidden="true"></div>

					<div class="fields">
						{@render line('name')}
						{@render line('phone')}
						<div class="field">
							<label for="order-city">יישוב</label>
							<div class="control">
								<CityField
									id="order-city"
									bind:value={$address.city}
									invalid={wrong('city')}
									describedby={wrong('city') ? 'order-city-error' : undefined}
								/>
								{@render verdict('city')}
							</div>
							{@render problem('city')}
						</div>
						{@render line('street')}
						{@render line('email')}
						<div class="field notes">
							<label for="order-teur">הערות <small>לא חובה</small></label>
							<div class="control">
								<textarea
									id="order-teur"
									name="teur"
									rows="2"
									placeholder="למשל: מידה, צבע הפנינים"
									bind:value={$address.teur}
								></textarea>
							</div>
						</div>
					</div>

					{#if failed}
						<div class="failure" role="alert" bind:this={failure}>
							<p>
								<strong>ההזמנה לא נשלחה.</strong> מה שמילאת נשמר כאן, ואפשר לנסות שוב. אם זה חוזר על
								עצמו, ברבי תקבל את ההזמנה גם בוואטסאפ.
							</p>
							<a
								class="chat"
								href={whatsapp(
									`רציתי להזמין באתר ${listOf($cart)} וההזמנה לא נשלחה. אפשר להזמין כאן?`
								)}
								target="_blank"
								rel="noopener noreferrer"
							>
								<WhatsappIcon /> להזמין בוואטסאפ
							</a>
						</div>
					{/if}

					<div class="pay">
						<p class="total">
							סך הכול <strong aria-live="polite">{money(total)}</strong>
						</p>
						<button class="shop-gold" aria-disabled={sending}>
							{sending ? 'ההזמנה נשלחת…' : 'לשליחת ההזמנה'}
						</button>
					</div>
				</form>
			</div>
		{/if}
	</div>
</dialog>

{#snippet line(key)}
	{@const { label, optional, input } = LINES[key]}
	<div class="field">
		<label for="order-{key}"
			>{label}
			{#if optional}<small>לא חובה</small>{/if}</label
		>
		<div class="control">
			<input
				{...input}
				id="order-{key}"
				name={key}
				bind:value={$address[key]}
				aria-invalid={wrong(key)}
				aria-describedby={wrong(key) ? `order-${key}-error` : undefined}
			/>
			{@render verdict(key)}
		</div>
		{@render problem(key)}
	</div>
{/snippet}

{#snippet verdict(key)}
	{#if good(key)}
		<svg class="heart" viewBox="0 0 24 24" aria-hidden="true">
			<path
				d="M12 20.5C5.5 15.6 2.8 12.2 2.8 8.6a4.9 4.9 0 0 1 9.2-2.4 4.9 4.9 0 0 1 9.2 2.4c0 3.6-2.7 7-9.2 11.9z"
			/>
		</svg>
	{/if}
{/snippet}

{#snippet problem(key)}
	{#if wrong(key)}<p class="error" id="order-{key}-error">{problems[key]}</p>{/if}
{/snippet}

<style>
	.booth-dialog {
		position: fixed;
		inset: 0;
		width: 100%;
		max-width: none;
		height: 100%;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		overflow: hidden auto;
		overscroll-behavior: contain;
		outline: none;
		background: rgba(64, 8, 34, 0.66);
		color: #5c0a30;
		font-family: 'Heebo', Arial, sans-serif;
		font-size: 17px;
		line-height: 1.5;
	}
	.booth-dialog[open] {
		display: flex;
		animation: appear 0.25s ease;
	}
	.booth-dialog::backdrop {
		background: none;
	}

	/*
	 * The pictures of the roof are a little wider than the booth. `--below` is the part of
	 * them under the gold edge of the cloth, which is where the booth itself begins, and
	 * `--scallops` is how far the cloth and its pearls hang over it. Both are shares of the
	 * width; they come from the measurements in `boutique/booth.js`.
	 */
	.booth {
		--below: 0.1465;
		--scallops: 12.5%;
		--edge: 7px;

		position: relative;
		flex: none;
		width: min(100% - 20px, 540px);
		margin: auto;
		padding-block: calc(10px + env(safe-area-inset-top, 0px)) 14px;
		animation: rise 0.45s cubic-bezier(0.2, 0.9, 0.3, 1.1);
	}
	.roof {
		--width: calc(100% + 16px);

		position: relative;
		z-index: 2;
		display: block;
		width: var(--width);
		margin-inline: -8px;
		margin-bottom: calc(var(--width) * -1 * var(--below));
		pointer-events: none;
		animation: land 0.5s 0.08s cubic-bezier(0.3, 0.9, 0.3, 1.25) backwards;
	}
	.roof img {
		display: block;
		width: 100%;
		height: auto;
	}
	.close {
		position: absolute;
		z-index: 3;
		top: calc(12px + env(safe-area-inset-top, 0px));
		left: 0;
		display: flex;
		align-items: center;
		justify-content: center;
		width: 46px;
		height: 46px;
		border: 2px solid #d9ae4e;
		border-radius: 999px;
		background: #fff8fb;
		box-shadow: 0 6px 14px rgba(58, 10, 31, 0.45);
		color: #c2185b;
	}
	svg {
		width: 22px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.6;
		stroke-linecap: round;
		stroke-linejoin: round;
	}

	/* Pink satin between two gold lines, like the frames in the shop window */
	.frame {
		position: relative;
		padding: var(--edge);
		border: 2px solid #d9ae4e;
		border-radius: 6px 6px 24px 24px;
		background: linear-gradient(#a30d4f, #ff9dba 30%, #fff0d2 52%, #ffa9c2 72%, #c2185b);
		box-shadow: 0 22px 50px rgba(40, 4, 20, 0.5);
	}
	.frame::before,
	.frame::after {
		content: '';
		position: absolute;
		z-index: 2;
		bottom: -7px;
		width: 22px;
		height: 22px;
		border-radius: 50%;
		background: radial-gradient(circle at 36% 30%, #fff, #fff3ef 32%, #f3cdd6 66%, #c98399);
		box-shadow: 0 3px 6px rgba(58, 10, 31, 0.4);
	}
	.frame::before {
		right: -7px;
	}
	.frame::after {
		left: -7px;
	}

	/* The quilted wall with what is ordered; the cloth hangs in front of its upper part */
	.wall {
		padding: calc(var(--scallops) + 14px) 10px 16px;
		border: 2px solid #d9ae4e;
		border-bottom: 0;
		background:
			linear-gradient(rgba(92, 10, 48, 0.5), rgba(92, 10, 48, 0) 90px),
			url('../../img/shop/order-quilt.webp') 50% 0 / 58px;
	}
	.basket {
		display: grid;
		grid-template-columns: minmax(0, 1fr);
		gap: 14px;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	.basket li {
		display: flex;
		align-items: stretch;
		border: 2px solid #d9ae4e;
		border-radius: 15px;
		background: #fff8fb;
		box-shadow: 0 8px 18px rgba(92, 10, 48, 0.35);
	}
	.photo {
		flex: none;
		width: 96px;
	}
	.photo img {
		width: 100%;
		height: 100%;
		border-radius: 0 12px 12px 0;
		object-fit: cover;
	}
	.basket .ticket {
		flex: 1;
		min-width: 0;
		padding: 8px 12px 10px;
	}
	h3 {
		font-size: 21px;
		line-height: 1.15;
		text-wrap: balance;
	}
	.row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 6px 8px;
		margin-top: 6px;
	}
	.stepper {
		display: flex;
		align-items: center;
		border: 2px solid #ecd3a0;
		border-radius: 999px;
		background: #fff;
	}
	.stepper button {
		display: grid;
		place-content: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		color: #b01550;
	}
	.stepper button:hover {
		background: #ffe0ea;
	}
	.stepper svg {
		width: 20px;
		stroke-width: 2.2;
	}
	.stepper span {
		min-width: 22px;
		font-weight: 600;
		text-align: center;
	}
	.price,
	.total strong {
		font-family: 'MakabiYG', 'Heebo', sans-serif;
		font-weight: 400;
		line-height: 1;
		white-space: nowrap;
		color: #c2185b;
	}
	.price {
		font-size: 26px;
	}

	/* The paper with the questions */
	.paper {
		display: flex;
		flex-direction: column;
		padding: 18px 18px 0;
		border: 2px solid #d9ae4e;
		border-radius: 0 0 15px 15px;
		background: #fff8fb;
	}
	h2 {
		font-size: 34px;
		outline: none;
	}
	.lead {
		margin: 2px 0 10px;
		font-size: 16px;
		text-wrap: pretty;
	}
	.pearls {
		flex: none;
		width: 100%;
		height: 12px;
		background: radial-gradient(
				circle at 7px 5.5px,
				#fff 0,
				#fbe9ed 2.4px,
				#d590a6 4.6px,
				rgba(213, 144, 166, 0) 5.2px
			)
			right 0 top 0 / 15px 12px round no-repeat;
	}
	.fields {
		display: grid;
		gap: 14px 20px;
		margin-block: 14px 18px;
	}
	label {
		display: block;
		margin-bottom: 4px;
		font-weight: 600;
		color: #6e0f3a;
	}
	small {
		margin-inline-start: 4px;
		font-size: 14px;
		font-weight: 400;
		color: #8a4f69;
	}
	.control {
		position: relative;
	}
	.control :global(:is(input, textarea)) {
		display: block;
		width: 100%;
		min-height: 50px;
		padding: 10px 16px;
		border: 2px solid #c06f8f;
		border-radius: 15px;
		background: #fff;
		box-shadow: inset 0 2px 5px rgba(110, 15, 58, 0.08);
		font: inherit;
		text-align: right;
		color: #5c0a30;
		caret-color: #e0246f;
		transition:
			border-color 0.15s ease,
			box-shadow 0.15s ease;
	}
	.control :global(input) {
		padding-left: 46px;
	}
	.control :global(:is(input, textarea):focus) {
		border-color: #b01550;
		box-shadow: 0 0 0 4px #f3dc8c;
		outline: none;
	}
	.control :global([aria-invalid='true']) {
		border-color: #a8002f;
		background: #fff3f4;
	}
	textarea {
		resize: vertical;
	}
	textarea::placeholder {
		color: #8a4f69;
	}
	.heart {
		position: absolute;
		top: 14px;
		left: 14px;
		width: 23px;
		fill: #e0246f;
		stroke: #d9ae4e;
		stroke-width: 1.6;
		pointer-events: none;
		animation: beat 0.35s cubic-bezier(0.3, 0.9, 0.3, 1.6);
	}
	.error {
		margin: 4px 0 0;
		font-size: 15px;
		font-weight: 600;
		color: #a8002f;
	}
	.failure {
		margin-bottom: 16px;
		scroll-margin-block: 20px 110px; /* clear of the bar below it */
		padding: 12px 16px 4px;
		border: 2px solid #a8002f;
		border-radius: 15px;
		background: #fff3f4;
	}
	.failure p {
		margin: 0;
	}
	.chat {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		font-weight: 500;
		color: #b01550;
		text-decoration: underline;
		text-underline-offset: 5px;
	}
	.chat :global(svg) {
		width: 22px;
	}

	/* The sum and the button stay in view while the paper moves under them */
	.pay {
		position: sticky;
		z-index: 1;
		bottom: 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 14px;
		margin-inline: -18px;
		padding: 12px 18px calc(16px + env(safe-area-inset-bottom, 0px));
		border-top: 2px solid #ecd3a0;
		border-radius: 0 0 13px 13px;
		background: #ffeaf1;
	}
	.total {
		margin: 0;
		font-size: 15px;
		line-height: 1.2;
		white-space: nowrap;
	}
	.total strong {
		display: block;
		font-size: 30px;
	}
	.pay .shop-gold {
		flex: 1;
		min-width: 0;
		max-width: 320px;
		min-height: 54px;
		padding-inline: 12px;
		font-size: clamp(21px, 6.2vw, 26px);
		white-space: nowrap;
	}
	.shop-gold[aria-disabled='true'] {
		cursor: progress;
		filter: saturate(0.6);
	}

	/* The order has arrived */
	.booth.small {
		max-width: 500px;
	}
	.thanks {
		display: flex;
		flex-direction: column;
		align-items: center;
		padding-inline: 14px;
		padding-bottom: 26px;
		border-bottom: 2px solid #d9ae4e;
		border-radius: 0 0 15px 15px;
	}
	.balloon {
		width: 104px;
		height: auto;
		margin-bottom: -22px;
		filter: drop-shadow(0 10px 12px rgba(92, 10, 48, 0.4));
		animation: float 3.6s ease-in-out infinite alternate;
	}
	.thanks .ticket {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		max-width: 420px;
		padding: 22px 22px 8px;
		border: 2px solid #d9ae4e;
		border-radius: 15px;
		background: #fff8fb;
		box-shadow: 0 12px 30px rgba(92, 10, 48, 0.4);
		text-align: center;
	}
	.thanks h2 {
		font-size: clamp(25px, 7.8vw, 36px);
	}
	.thanks p {
		margin: 6px 0 14px;
		text-wrap: balance;
	}
	bdi {
		white-space: nowrap;
	}
	.receipt {
		width: 100%;
		margin: 8px 0 18px;
		padding: 0;
		list-style: none;
	}
	.receipt li {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding-block: 4px;
		text-align: start;
	}
	.thanks .chat {
		margin-top: 10px;
	}
	/* Its line is kept free, so that nothing moves when the email has been sent */
	.thanks .mailed {
		min-height: 1.5em;
		margin: 4px 0 8px;
		font-size: 15px;
	}
	.mailed bdi {
		white-space: normal;
		overflow-wrap: anywhere;
	}

	/* Side by side: what is ordered on the right, the questions on the left */
	@media (min-width: 800px) {
		.booth-dialog {
			scrollbar-width: thin;
			scrollbar-color: #d9ae4e transparent;
		}
		.booth:not(.small) {
			--below: 0.0734;
			--edge: 9px;

			width: min(100% - 48px, 980px);
		}
		.booth:not(.small) .roof {
			--width: calc(100% + 28px);

			margin-inline: -14px;
		}
		.booth:not(.small) .frame {
			display: grid;
			grid-template-columns: minmax(270px, 34%) 1fr;
		}
		.close {
			top: 18px;
		}
		.wall:not(.thanks) {
			padding: 76px 22px 24px;
			border-bottom: 2px solid #d9ae4e;
			border-left: 0;
			border-radius: 0 0 15px 0;
			background-size: auto, 72px;
		}
		.basket.single {
			height: 100%;
		}
		.basket.single li {
			flex-direction: column;
			gap: 26px;
			border: 0;
			background: none;
			box-shadow: none;
		}
		/* The photo hangs in a frame with a pearl on every corner, like the ones in the window */
		.single .photo {
			position: relative;
			flex: 1;
			width: auto;
			min-height: 190px;
			margin: 10px 10px 0;
			border: 2px solid #d9ae4e;
			box-shadow:
				0 0 0 8px #c2185b,
				0 0 0 10px #d9ae4e,
				0 14px 26px 6px rgba(92, 10, 48, 0.45);
		}
		.single .photo::after {
			--pearl: radial-gradient(circle, #fff, #fff3ef 40%, #e9b4c2 66%, rgba(201, 131, 153, 0) 72%);

			content: '';
			position: absolute;
			inset: -18px;
			background:
				var(--pearl) 0 0,
				var(--pearl) 100% 0,
				var(--pearl) 0 100%,
				var(--pearl) 100% 100%;
			background-repeat: no-repeat;
			background-size: 24px 24px;
			pointer-events: none;
		}
		.single .photo img {
			position: absolute;
			inset: 0;
			border-radius: 0;
		}
		.single .ticket {
			flex: none;
			padding: 12px 18px 14px;
			border: 2px solid #d9ae4e;
			border-radius: 15px;
			background: #fff8fb;
			box-shadow: 0 8px 18px rgba(92, 10, 48, 0.35);
		}
		h3 {
			font-size: 23px;
		}
		.single h3 {
			font-size: 26px;
		}
		.paper {
			padding: 74px 32px 0;
			border-radius: 0 0 0 15px;
		}
		h2 {
			font-size: 38px;
		}
		.fields {
			grid-template-columns: 1fr 1fr;
		}
		.pay {
			margin-inline: -32px;
			margin-top: auto;
			padding: 14px 32px 18px;
			border-radius: 0 0 0 13px;
		}
		.pay .shop-gold {
			font-size: 27px;
		}
	}

	/* Laptops: everything closer together, so the whole booth is in view at once */
	@media (min-width: 800px) and (max-height: 767px) {
		.booth:not(.small) {
			padding-block: 4px 9px;
		}
		.wall:not(.thanks) {
			padding-block: 66px 16px;
		}
		.single .photo {
			min-height: 150px;
		}
		.paper {
			padding-top: 60px;
		}
		.paper .pearls {
			display: none;
		}
		h2 {
			font-size: 34px;
			line-height: 1.1;
		}
		.lead {
			margin-bottom: 0;
		}
		.fields {
			gap: 8px 20px;
			margin-block: 8px 12px;
		}
		label {
			margin-bottom: 2px;
		}
		.control :global(:is(input, textarea)) {
			min-height: 46px;
			padding-block: 7px;
		}
		textarea {
			height: 46px;
		}
		.heart {
			top: 12px;
		}
		.pay {
			padding-block: 9px 13px;
		}
	}
	/* Phones held sideways have no room for a bar that stays */
	@media (max-height: 480px) {
		.pay {
			position: static;
		}
	}

	@keyframes appear {
		from {
			opacity: 0;
		}
	}
	@keyframes rise {
		from {
			opacity: 0;
			transform: translateY(70px);
		}
	}
	@keyframes land {
		from {
			opacity: 0;
			transform: translateY(-46px);
		}
	}
	@keyframes beat {
		from {
			transform: scale(0);
		}
	}
	@keyframes float {
		to {
			transform: translateY(-10px) rotate(3deg);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.booth-dialog[open],
		.booth,
		.roof,
		.heart,
		.balloon {
			animation: none;
		}
	}
</style>
