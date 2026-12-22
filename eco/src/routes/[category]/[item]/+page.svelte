<script>
	import { run } from 'svelte/legacy';
	import { Head } from 'svead';
	import { browser } from '$app/environment';
	import { page } from '$app/stores';

	import ItemPage from '$lib/comonents/item/ItemPage.svelte';
	import ProductWindow from '$lib/comonents/shop/ProductWindow.svelte';
	import { photoOf } from '$lib/comonents/shop/shop.js';
	import OrderForm from '$lib/comonents/shop/OrderForm.svelte';
	import WhatsappButton from '$lib/comonents/whatsappButton.svelte';
	import { products, cart } from '$lib/stores/cart.js';

	/** @type {{data: any}} */
	let { data } = $props();

	// 'classic' — התצוגה המעוצבת (ברירת מחדל, חלון הראווה התלת־ממדי), 'easy' — התצוגה הנוחה.
	// ממפה ערכי ?view= בכתובת לאחד משני המצבים (עובד גם ב-SSR).
	function normView(v) {
		if (!v) return null;
		v = v.toLowerCase();
		if (['easy', 'simple', 'soft', 'clean', 'נוח'].includes(v)) return 'easy';
		if (['classic', 'full', 'regular', 'design', 'heavy', 'מעוצב'].includes(v)) return 'classic';
		return null;
	}
	// קדימות: פרמטר ה-URL (שיתופי, זהה בשרת ובדפדפן) > העדפה שמורה ב-localStorage > ברירת מחדל.
	function initialView() {
		const q = normView($page.url.searchParams.get('view'));
		if (q) return q;
		if (browser && localStorage.getItem('barb-item-view') === 'easy') return 'easy';
		return 'classic';
	}
	let viewMode = $state(initialView());
	function toggleView() {
		viewMode = viewMode === 'easy' ? 'classic' : 'easy';
		if (browser) {
			localStorage.setItem('barb-item-view', viewMode);
			// משקף את הבחירה בכתובת כדי שהקישור יהיה שיתופי, בלי ניווט/טעינה מחדש.
			const url = new URL(window.location.href);
			url.searchParams.set('view', viewMode === 'easy' ? 'simple' : 'design');
			history.replaceState(history.state, '', url);
		}
	}

	let id = $state(data.id);
	let kind = $state(), url = $state(), des = $state(), price = $state();

	let imga = $state(), imgb = $state(), imgc = $state(), imgd = $state(), imge = $state(), shem = $state(), is1vid = $state(), is4vid = $state();

	let prod = $state({});

	/** פותח את טופס ההזמנה. תכשיט שכבר נמצא בהזמנה לא נוסף שוב, כי את הכמות משנים בטופס עצמו. */
	function addToCart() {
		if (!$cart.some((item) => item.id === prod.id)) $cart = [...$cart, { ...prod }];
		open();
	}

	let isOpen = $state(false);
	const open = () => {
		isOpen = true;
	};
	const close = () => {
		isOpen = false;
	};
	/** שולח לשרת של האתר, ומחזיר אם זה הצליח. כישלון כאן לא נוגע בהזמנה, שכבר נשמרה. */
	async function tell(path, message) {
		try {
			const response = await fetch(path, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(message)
			});
			if (!response.ok) throw new Error(`status ${response.status}`);
			return true;
		} catch (error) {
			console.error(`${path} did not send the notification`, error);
			return false;
		}
	}
	/**
	 * ההזמנה כבר שמורה ב-Strapi; כאן מודיעים עליה לברבי בטלגרם, ולמי שהשאירה כתובת שולחים
	 * אישור במייל. מחזיר אם האישור נשלח.
	 */
	async function notify({ items, ...order }) {
		tell('/api/teleg', order);
		return order.email ? tell('/api/mail', { name: order.name, email: order.email, items }) : false;
	}
	run(() => {
		id = data.id;
	});
	run(() => {
		if (data.loading == false) {
			imga = data.pdata?.data?.attributes.img1.data?.attributes.url;
			imgb = data.pdata?.data?.attributes.img2.data?.attributes.url || imga;
			imgc = data.pdata?.data?.attributes.img3.data?.attributes.url || imga;
			imgd = data.pdata?.data?.attributes.img4.data?.attributes.url || imga;
			imge = data.pdata?.data.attributes.img5.data || new Array(imga);
			shem = data.pdata?.data.attributes.name;
			kind = data.pdata?.data.attributes.kind;
			url = data.pdata?.data.attributes.url;
			des = data.pdata?.data.attributes.des;
			price = data.pdata?.data.attributes.price;
			is1vid = data.pdata?.data.attributes.img1.data?.attributes.mime == 'video/mp4' ? true : false;
			is4vid = data.pdata?.data.attributes.img4.data?.attributes.mime == 'video/mp4' ? true : false;
		}
	});
	run(() => {
		if (data.loading == false) {
			// לתמונה קטנה Strapi לא מייצר גרסת small, ואז משתמשים בקובץ עצמו
			const file = data.pdata.data.attributes.img1.data?.attributes;
			const image = file?.formats?.small?.url ?? file?.url;
			$products.push({
				name: data.pdata.data.attributes.name,
				image,
				id: data.pdata.data.id,
				price: data.pdata.data.attributes.price,
				quantity: 1
			});
			prod = {
				name: data.pdata.data.attributes.name,
				image,
				id: data.pdata.data.id,
				price: data.pdata.data.attributes.price,
				quantity: 1
			};
		}
	});
	let w = $state(0);

	// נתוני התצוגה המעוצבת
	const item = $derived(data.pdata?.data?.attributes);
	const itemName = $derived(item?.name?.trim() ?? '');
	const photos = $derived.by(() => {
		const files = [item?.img1, item?.img2, item?.img3, item?.img4].map((img) => img?.data);
		const found = [...files, ...(item?.img5?.data ?? [])].map(photoOf).filter(Boolean);
		return found.filter((photo, i) => found.findIndex((other) => other.src === photo.src) === i);
	});
	const related = $derived(
		(data.relatedP ?? []).map((other) => ({
			name: other.attributes.name?.trim(),
			href: `/${other.attributes.categories?.data?.[0]?.id ?? $page.params.category}/${other.id}`,
			photo: photoOf(other.attributes.img1?.data)
		}))
	);
	const ordered = $derived($cart.find((inCart) => inCart.id === data.pdata?.data?.id)?.quantity ?? 0);
</script>

<Head
	title="{itemName} | BarB עיצוב אישי ואומנות בטבריה"
	description="{itemName} בעבודת יד ובהתאמה אישית מהסטודיו של ברבי בטבריה."
	canonical="https://barbracha.vercel.app/{$page.params.category}/{data.id}"
/>

{#if isOpen}
	<OrderForm onclose={close} onordered={notify} />
{/if}

<div class="viewToggle" class:besideCard={viewMode === 'classic'} dir="rtl">
	<button type="button" class="toggleBtn" onclick={toggleView}>
		{viewMode === 'classic' ? '✨ לתצוגה נוחה' : '🎀 לתצוגה המעוצבת'}
	</button>
</div>

<div class="fullwidth" bind:clientWidth={w}>
	{#if viewMode === 'easy'}
		<!-- bottom-20 במובייל כדי לא להתנגש בבר הקנייה הדביק. לתצוגה המעוצבת יש כפתור וואטסאפ משלה -->
		<div class="fixed bottom-20 left-2 z-[9999] lg:bottom-2">
			<WhatsappButton text={data?.pdata?.data?.attributes?.name} />
		</div>
		{#if data.loading == true}
			<ItemPage low={true} {w} />
		{:else}
			<ItemPage
				onaddto={addToCart}
				shopsi={data.pdata}
				{is4vid}
				{is1vid}
				low={false}
				{shem}
				{imga}
				{imgb}
				{imgc}
				{imgd}
				{imge}
				{id}
				{kind}
				{url}
				{des}
				{price}
				{w}
			/>
		{/if}
	{:else}
		{#key data.id}
			<ProductWindow
				name={itemName}
				price={item?.price}
				description={item?.des?.replace(/^[\s,]+/, '').trim()}
				{photos}
				back="/{$page.params.category}"
				{related}
				{ordered}
				onbuy={addToCart}
				onfinish={open}
			/>
		{/key}
	{/if}
</div>

<style>
	.viewToggle {
		position: fixed;
		top: 0.5rem;
		left: 50%;
		transform: translateX(-50%);
		z-index: 220;
	}
	/* במסך רחב כרטיס הפרטים מתחיל קצת מימין לאמצע, והכפתור נשאר משמאל לו */
	@media (min-aspect-ratio: 9/10) and (min-width: 800px) {
		.besideCard {
			transform: translateX(-92%);
		}
	}
	.toggleBtn {
		min-height: 44px;
		padding: 0.4rem 1.2rem;
		border-radius: 9999px;
		background: linear-gradient(180deg, #d52474 0%, #aa1f5d 100%);
		color: #fff6d5;
		border: 2px solid #fff6d5;
		font-size: 1rem;
		font-weight: 700;
		box-shadow: 0 4px 14px rgba(58, 10, 31, 0.35);
		cursor: pointer;
		white-space: nowrap;
	}
	.toggleBtn:focus-visible {
		outline: 3px solid #fff6d5;
		outline-offset: 2px;
	}
	.fullwidth {
		width: 100%;
	}
</style>
