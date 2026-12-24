<script lang="ts">
	import { Head } from 'svead';
	import { beadSpace } from '$lib/utils/jewelLayout';
	import { whatsapp } from '$lib/comonents/shop/shop.js';
	import '$lib/comonents/shop/controls.css';
	import '$lib/comonents/shop/studio.css';
	import AtelierRoom from '$lib/components/jewelry/AtelierRoom.svelte';
	import WhatsappIcon from '$lib/comonents/shop/WhatsappIcon.svelte';
	import roofWide from '$lib/img/shop/order-roof-wide.webp';
	import roofTall from '$lib/img/shop/order-roof-tall.webp';
	import balloon from '$lib/img/shop/order-heart.webp';
	import lookPearl from '$lib/img/studio/look-pearl.webp';
	import lookGold from '$lib/img/studio/look-gold.webp';
	import lookName from '$lib/img/studio/look-name.webp';
	import bowNecklace from '$lib/img/studio/bow-necklace.webp';
	import bowEarrings from '$lib/img/studio/bow-earrings.webp';

	const DESIGNER_URL = '/customjewelry';

	const small = import.meta.glob<string>('$lib/img/studio/{bead,charm,pendant,letter}-*.webp', {
		eager: true,
		import: 'default',
		query: '?url'
	});
	const picture = (name: string) => small[`/src/lib/img/studio/${name}.webp`];

	/** What lies on the table, by the names of the pictures */
	const table = [
		{
			title: 'חרוזים',
			text: 'קטנים לצמיד עדין, גדולים להצהרה.',
			pieces: [
				['bead-pearl', 'פנינה'],
				['bead-gold', 'זהב'],
				['bead-silver', 'כסף'],
				['bead-pink', 'קריסטל ורוד'],
				['bead-blue', 'קריסטל כחול'],
				['bead-wood', 'עץ']
			]
		},
		{
			title: 'קסמים',
			text: 'נתלים ליד הסוגר, אחד מכל צד.',
			pieces: [
				['charm-heart', 'לב'],
				['charm-star', 'כוכב'],
				['charm-hamsa', 'חמסה'],
				['charm-eye', 'עין'],
				['charm-key', 'מפתח'],
				['charm-butterfly', 'פרפר']
			]
		},
		{
			title: 'תליונים',
			text: 'אחד גדול, במרכז.',
			pieces: [
				['pendant-heart', 'לב גדול'],
				['pendant-tree', 'עץ החיים'],
				['pendant-star', 'מגן דוד'],
				['pendant-infinity', 'אינפיניטי']
			]
		}
	];
	const words = [
		{ dir: 'rtl', word: 'אהבה', letters: ['alef', 'he', 'bet', 'he'] },
		{ dir: 'ltr', word: 'love', letters: ['l', 'o', 'v', 'e'] }
	] as const;

	const looks = [
		{ image: lookPearl, title: 'פנינה לבנה', caption: 'קלאסי, הולך עם הכול' },
		{ image: lookGold, title: 'זהב וקריסטל', caption: 'חגיגי, לאירועים' },
		{ image: lookName, title: 'עם השם שלך', caption: 'ואין עוד אחד כזה' }
	];

	const steps = [
		{
			title: 'בוחרים בסיס',
			body: 'צמיד, שרשרת פפיון או עגילי פפיון. הבסיס קובע את הצורה, וכל השאר שלך.'
		},
		{
			title: 'מודדים את היד',
			body: 'בצמיד בוחרים היקף יד, ומספר החרוזים מסתדר לפיו.'
		},
		{
			title: 'כותבים שם',
			body: 'בעברית או באנגלית. האותיות נשזרות במרכז הצמיד, בכיוון הנכון.'
		},
		{
			title: 'שוזרים חרוזים',
			body: 'נוגעים במקום על התכשיט ובוחרים מה לשים בו. התכשיט והמחיר משתנים מיד.'
		},
		{
			title: 'שולחים לי',
			body: 'משאירים שם, טלפון וכתובת. אני מתקשרת לתאם, ומכינה אותו ביד בטבריה.'
		}
	];

	const faq = [
		{
			q: 'אני לא מבינה בעיצוב. זה מסובך?',
			a: 'ממש לא. בוחרים חרוז אחד שאהבת, לוחצים על "למלא את השאר", ויש לך תכשיט שלם. משם מחליפים רק מה שמתחשק.'
		},
		{
			q: 'איך אדע שהצמיד יהיה במידה?',
			a: 'בוחרים את היקף פרק היד, בין 12 ל-25 ס"מ. המעצבת מחשבת כמה חרוזים נכנסים, ומשאירה מרווח לנוחות ומקום לסוגר. חרוזים גדולים תופסים יותר מקום, ולכן נכנסים פחות מהם.'
		},
		{
			q: 'אפשר לכתוב בעברית?',
			a: 'כן, בעברית וגם באנגלית. יש חרוז לכל אות, והשם מסתדר לבד במרכז הצמיד. לאותיות הסופיות אין חרוז משלהן, ולכן ם נכתבת כמו מ רגילה.'
		},
		{
			q: 'ואם אצטרך להפסיק באמצע?',
			a: 'העיצוב נשמר במכשיר שלך. אפשר לסגור את הדף ולהמשיך מאותו מקום במשך 24 שעות.'
		},
		{
			q: 'כמה זה עולה?',
			a: 'מחיר הבסיס של התכשיט ועוד המחיר של מה ששמת עליו. הסכום מופיע לאורך כל העיצוב, ורואים אותו לפני ששולחים. באתר לא משלמים: מתאמים הכול איתי בטלפון.'
		},
		{
			q: 'מה קורה אחרי שאני שולחת?',
			a: 'ההזמנה מגיעה אליי יחד עם התמונה של העיצוב שלך, ואני מתקשרת לתאם את הפרטים. את התכשיט אני מכינה בעבודת יד בסטודיו בטבריה.'
		}
	];

	const PEARL_CM = 0.8;
	let wrist = $state(17);
	const fitting = $derived(Math.floor(beadSpace(wrist) / PEARL_CM + 0.05));

	const jsonLd = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'Service',
		name: 'עיצוב תכשיט אישי אונליין – ברבי עיצובים',
		serviceType: 'עיצוב תכשיטים בהתאמה אישית',
		description:
			'מעצבת תכשיטים אינטראקטיבית: בוחרים תבנית, מידת יד, טקסט אישי בחרוזי אותיות, חרוזים, קסמים ותליונים — ומזמינים תכשיט בעבודת יד.',
		areaServed: 'IL',
		provider: {
			'@type': 'LocalBusiness',
			name: 'ברבי עיצובים',
			address: {
				'@type': 'PostalAddress',
				addressLocality: 'טבריה',
				addressCountry: 'IL'
			}
		},
		url: 'https://barbracha.vercel.app/tachshit-ishi',
		potentialAction: {
			'@type': 'Action',
			name: 'התחילי לעצב',
			target: 'https://barbracha.vercel.app/customjewelry'
		}
	});

	const faqLd = JSON.stringify({
		'@context': 'https://schema.org',
		'@type': 'FAQPage',
		mainEntity: faq.map((item) => ({
			'@type': 'Question',
			name: item.q,
			acceptedAnswer: { '@type': 'Answer', text: item.a }
		}))
	});
</script>

<Head
	title="עיצוב תכשיט אישי אונליין | בחרי תבנית, חרוזים ואותיות – ברבי עיצובים טבריה"
	description="עצבי תכשיט משלך אונליין: כמה תבניות לבחירה, מגוון חרוזים – פנינה, זהב, כסף, קריסטל ועץ, חרוזי אותיות בעברית ובאנגלית, קסמים ותליונים. מותאם למידת היד, בעבודת יד בטבריה."
	canonical="https://barbracha.vercel.app/tachshit-ishi"
	openGraph={{
		title: 'עיצוב תכשיט אישי אונליין | ברבי עיצובים – טבריה',
		description:
			'בחרי תבנית, מידת יד, טקסט אישי בחרוזי אותיות, חרוזים וקסמים — וצרי תכשיט שהוא רק שלך. תצוגה מקדימה בזמן אמת, ייצור בעבודת יד בטבריה.',
		url: 'https://barbracha.vercel.app/tachshit-ishi',
		siteName: 'ברבי עיצובים',
		image: {
			url: 'https://res.cloudinary.com/barb1/image/upload/v1672529650/%D7%A6%D7%99%D7%9C%D7%95%D7%9D_%D7%9E%D7%A1%D7%9A_20221108_142006_tmkrfo.png',
			width: 1080,
			height: 1080,
			alt: 'עיצוב תכשיט אישי אונליין – ברבי עיצובים טבריה'
		}
	}}
/>

<svelte:head>
	<link rel="preload" href="/MakabiYG.ttf" as="font" type="font/ttf" crossorigin="anonymous" />
	{@html `<script type="application/ld+json">${jsonLd}</script>`}
	{@html `<script type="application/ld+json">${faqLd}</script>`}
</svelte:head>

<main class="shop">
	<AtelierRoom />

	<!-- The front of the counter goes on down, with everything that is on it -->
	<section class="counter">
		<div class="wrap">
			<h2 class="shop-title">מה מחכה על השולחן</h2>
			<p class="lead">כל מקום על התכשיט הוא בחירה שלך: חומר, גודל, צבע, אות או קסם.</p>

			<div class="trays">
				{#each table as { title, text, pieces }}
					<section class="tray">
						<h3 class="shop-title">{title}</h3>
						<p>{text}</p>
						<ul>
							{#each pieces as [file, name]}
								<li>
									<img src={picture(file)} alt="" width="200" height="200" loading="lazy" />
									{name}
								</li>
							{/each}
						</ul>
					</section>
				{/each}
				<section class="tray">
					<h3 class="shop-title">אותיות</h3>
					<p>שם של מישהי אהובה, או מילה שמחזיקה אותך.</p>
					<div class="words">
						{#each words as { dir, word, letters }}
							<span {dir} role="img" aria-label="המילה {word} בחרוזי אותיות">
								{#each letters as letter}
									<img
										src={picture(`letter-${letter}`)}
										alt=""
										width="200"
										height="200"
										loading="lazy"
									/>
								{/each}
							</span>
						{/each}
					</div>
				</section>
			</div>
		</div>
	</section>

	<section class="looks studio-quilt">
		<div class="wrap">
			<div class="title-paper shop-paper">
				<h2 class="shop-title">אותו צמיד, שלוש נשים שונות</h2>
				<p>רק החרוזים התחלפו. ככה התכשיט יוצא דומה לך, ולא למישהי אחרת.</p>
			</div>
			<ul class="frames">
				{#each looks as { image, title, caption }}
					<li>
						<div class="studio-arch">
							<div class="studio-velvet">
								<img src={image} alt="צמיד: {title}" width="640" height="640" loading="lazy" />
							</div>
						</div>
						<p class="plate shop-paper"><strong class="shop-title">{title}</strong>{caption}</p>
					</li>
				{/each}
			</ul>

			<div class="bows">
				<div class="title-paper shop-paper">
					<h2 class="shop-title">ולא רק צמידים</h2>
					<p>יש גם שרשרת פפיון ועגילי פפיון, וגם בהם בוחרים כל חרוז.</p>
				</div>
				{#each [[bowNecklace, 'שרשרת פפיון מפנינים'], [bowEarrings, 'עגיל פפיון מפנינים']] as [image, alt]}
					<div class="studio-arch">
						<div class="studio-velvet">
							<img src={image} {alt} width="640" height="640" loading="lazy" />
						</div>
					</div>
				{/each}
			</div>
		</div>
	</section>

	<section class="how" id="how">
		<div class="wrap">
			<h2 class="shop-title">איך זה עובד</h2>
			<p class="lead">חמישה צעדים, בטלפון או במחשב, בקצב שלך.</p>
			<ol>
				{#each steps as { title, body }, i}
					<li>
						<span class="bead shop-title" aria-hidden="true">{i + 1}</span>
						<h3 class="shop-title">{title}</h3>
						<p>{body}</p>
					</li>
				{/each}
			</ol>

			<div class="fit shop-paper">
				<div>
					<h2 class="shop-title">יושב בדיוק על היד</h2>
					<p>
						צמיד יפה שלא במידה נשאר במגירה. לכן מודדים את היד בסרט ובסרגל, והמעצבת עושה את החשבון,
						כולל מרווח לנוחות ומקום לסוגר.
					</p>
				</div>
				<div class="measure">
					<label for="wrist">
						היקף יד של <strong>{wrist} ס"מ</strong>
					</label>
					<div class="tape">
						<div class="ticks" aria-hidden="true">
							{#each Array(14) as _, i}<span>{i + 12}</span>{/each}
						</div>
						<input id="wrist" type="range" min="12" max="25" step="0.5" bind:value={wrist} />
					</div>
					<p aria-live="polite">נכנסים בו <strong>{fitting}</strong> חרוזי פנינה.</p>
				</div>
			</div>
		</div>
	</section>

	<section class="questions studio-quilt">
		<div class="wrap">
			<div class="answers shop-paper">
				<h2 class="shop-title">שאלות ששאלו אותי</h2>
				<div class="studio-pearls" aria-hidden="true"></div>
				{#each faq as { q, a }}
					<details>
						<summary>
							{q}
							<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
						</summary>
						<p>{a}</p>
					</details>
				{/each}
			</div>

			<div class="last">
				<picture>
					<source media="(min-width: 700px)" srcset={roofWide} width="1960" height="414" />
					<img src={roofTall} alt="" width="1080" height="431" loading="lazy" />
				</picture>
				<div class="door shop-paper">
					<img class="balloon" src={balloon} alt="" width="420" height="688" loading="lazy" />
					<div>
						<h2 class="shop-title">מתחילים?</h2>
						<p>לעצב לא עולה כלום ולא מחייב. את התמונה אפשר לשמור גם בלי להזמין.</p>
						<a class="shop-gold" href={DESIGNER_URL}>לפתוח את המעצבת</a>
						<p class="others">
							<a
								href={whatsapp('אשמח להתייעץ איתך על תכשיט בעיצוב אישי')}
								target="_blank"
								rel="noopener noreferrer"><WhatsappIcon /> קודם לדבר איתי בוואטסאפ</a
							>
							<a href="/sadnaot">לעצב איתי פנים אל פנים, בסדנה בטבריה</a>
						</p>
					</div>
				</div>
			</div>
		</div>
	</section>
</main>

<style>
	main {
		overflow: clip;
		font-family: 'Heebo', Arial, sans-serif;
		font-size: 18px;
		line-height: 1.55;
		color: #5c0a30;
	}
	.wrap {
		width: min(100% - 40px, 1160px);
		margin: auto;
	}
	h2 {
		font-size: clamp(34px, 4.4vw, 54px);
		line-height: 1.1;
		text-wrap: balance;
	}
	.lead {
		max-width: 36em;
		margin: 8px auto 0;
		font-size: 20px;
		text-align: center;
		text-wrap: balance;
	}

	/* ---------- the table ---------- */
	.counter {
		padding-block: 54px 70px;
		border-top: 3px solid #d9ae4e;
		background: linear-gradient(#b8135a, #86093f);
		color: #ffe9f1;
	}
	.counter h2,
	.counter h3 {
		color: #f6d98b;
	}
	.counter h2 {
		text-align: center;
	}
	.trays {
		display: grid;
		grid-template-columns: repeat(10, 1fr);
		gap: 22px;
		margin-top: 34px;
	}
	.tray {
		grid-column: span 6;
		padding: 18px 24px 20px;
		border: 2px solid #d9ae4e;
		border-radius: 24px;
		background: radial-gradient(circle at 40% 0, #e02a6d, #b3104f 70%);
		box-shadow:
			inset 0 0 0 5px rgba(255, 220, 232, 0.16),
			0 16px 30px rgba(60, 4, 28, 0.35);
	}
	.tray:nth-child(4n + 2),
	.tray:nth-child(4n + 3) {
		grid-column: span 4;
	}
	h3 {
		font-size: 30px;
		line-height: 1.15;
	}
	.tray p {
		margin: 0;
	}
	.tray ul {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 14px 8px;
		margin: 16px 0 0;
		padding: 0;
		font-weight: 500;
		text-align: center;
		line-height: 1.25;
		list-style: none;
	}
	.tray:nth-child(3) ul {
		grid-template-columns: repeat(2, 1fr);
	}
	.tray img {
		display: block;
		width: 84px;
		height: auto;
		margin: 0 auto 6px;
		filter: drop-shadow(0 7px 6px rgba(70, 4, 32, 0.55));
	}
	.tray:first-child img {
		width: 104px;
	}
	.words {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: center;
		gap: 14px 34px;
		margin-top: 20px;
	}
	.words span {
		display: flex;
	}
	.words img {
		width: 88px;
		margin: 0 -2px;
	}

	/* ---------- the frames ---------- */
	.looks {
		padding-block: 60px 74px;
		border-block: 3px solid #d9ae4e;
	}
	.title-paper {
		width: fit-content;
		max-width: 100%;
		margin: auto;
		padding: 16px 38px 18px;
		border-radius: 26px;
		text-align: center;
	}
	.title-paper p {
		margin: 6px 0 0;
		text-wrap: balance;
	}
	.frames {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 34px;
		margin: 38px 0 0;
		padding: 0;
		list-style: none;
	}
	.frames .studio-arch {
		aspect-ratio: 5 / 6;
	}
	.studio-velvet {
		display: flex;
		align-items: center;
		justify-content: center;
		overflow: hidden;
	}
	.studio-velvet img {
		width: 88%;
		height: auto;
		filter: drop-shadow(0 10px 10px rgba(70, 4, 32, 0.45));
	}
	.plate {
		position: relative;
		width: fit-content;
		min-width: 70%;
		margin: -26px auto 0;
		padding: 7px 24px 10px;
		border-radius: 18px;
		line-height: 1.3;
		text-align: center;
	}
	.plate strong {
		display: block;
		font-size: 27px;
	}
	.bows {
		display: grid;
		grid-template-columns: 1.3fr 1fr 1fr;
		align-items: center;
		gap: 34px;
		margin-top: 54px;
	}
	.bows .studio-arch {
		aspect-ratio: 1;
	}
	.bows h2 {
		font-size: clamp(32px, 3.4vw, 42px);
	}

	/* ---------- the string of steps ---------- */
	.how {
		padding-block: 60px 72px;
		background: #fff3f7;
	}
	.how > .wrap > h2 {
		text-align: center;
	}
	ol {
		position: relative;
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 18px;
		margin: 40px 0 0;
		padding: 0;
		text-align: center;
		list-style: none;
	}
	ol li {
		position: relative;
	}
	/* Pearls between one gold bead and the next */
	ol li:not(:last-child)::before {
		content: '';
		position: absolute;
		top: 25px;
		right: calc(50% + 38px);
		left: calc(-50% + 20px);
		height: 24px;
		background: radial-gradient(
				circle at 11px 10px,
				#fff 0,
				#fff3ef 4px,
				#f3cdd6 8.5px,
				#c98399 11.4px,
				rgba(201, 131, 153, 0) 12px
			)
			right 0 top 0 / 24px 24px round no-repeat;
	}
	.bead {
		display: grid;
		place-content: center;
		width: 74px;
		height: 74px;
		margin: 0 auto 12px;
		border-radius: 50%;
		background: radial-gradient(circle at 36% 28%, #fffbe2, #f6dc85 34%, #d9a942 70%, #9a6f22);
		box-shadow: 0 8px 14px rgba(110, 15, 58, 0.28);
		font-size: 38px;
		line-height: 1;
		color: #8e1246;
	}
	ol h3 {
		font-size: 27px;
	}
	ol p {
		margin: 4px 0 0;
		font-size: 17px;
		text-wrap: pretty;
	}

	.fit {
		display: grid;
		grid-template-columns: 1fr 1.1fr;
		align-items: center;
		gap: 20px 48px;
		margin-top: 54px;
		padding: 28px 38px 30px;
		border-radius: 28px;
	}
	.fit h2 {
		font-size: clamp(32px, 3.4vw, 42px);
	}
	.fit p {
		margin: 8px 0 0;
	}
	.measure {
		font-size: 19px;
	}
	.measure strong {
		font-size: 24px;
		color: #b01550;
	}
	/* A golden measuring tape; the pearl on it is the handle */
	.tape {
		position: relative;
		margin-top: 10px;
		padding: 8px 12px 0;
		border: 2px solid #bf953f;
		border-radius: 12px;
		background: linear-gradient(#fcf6ba, #f3dc8c 60%, #e2be5b);
		box-shadow: 0 8px 16px rgba(110, 15, 58, 0.2);
	}
	/* The middle of the handle, 30px wide, stands over its number */
	.ticks {
		display: flex;
		justify-content: space-between;
		padding-inline: 2px;
		font-size: 14px;
		font-weight: 600;
		line-height: 1;
		color: #6e0f3a;
	}
	.ticks span {
		position: relative;
		width: 26px;
		padding-bottom: 14px;
		text-align: center;
	}
	.ticks span::after {
		content: '';
		position: absolute;
		bottom: 0;
		right: calc(50% - 1px);
		width: 2px;
		height: 10px;
		background: #8a5a1c;
	}
	input {
		display: block;
		width: 100%;
		height: 44px;
		margin: 0;
		appearance: none;
		background: none;
		cursor: pointer;
	}
	input::-webkit-slider-runnable-track {
		height: 6px;
		border-radius: 3px;
		background: #b01550;
	}
	input::-moz-range-track {
		height: 6px;
		border-radius: 3px;
		background: #b01550;
	}
	input::-webkit-slider-thumb {
		width: 30px;
		height: 30px;
		margin-top: -12px;
		border: 0;
		border-radius: 50%;
		appearance: none;
		background: radial-gradient(circle at 36% 30%, #fff, #fff3ef 32%, #f3cdd6 66%, #c98399);
		box-shadow: 0 3px 7px rgba(58, 10, 31, 0.5);
	}
	input::-moz-range-thumb {
		width: 30px;
		height: 30px;
		border: 0;
		border-radius: 50%;
		background: radial-gradient(circle at 36% 30%, #fff, #fff3ef 32%, #f3cdd6 66%, #c98399);
		box-shadow: 0 3px 7px rgba(58, 10, 31, 0.5);
	}
	input:focus-visible {
		outline: 3px solid #5c0a30;
		outline-offset: -4px;
		border-radius: 10px;
	}

	/* ---------- questions, and the way in ---------- */
	.questions {
		padding-block: 60px 80px;
		border-top: 3px solid #d9ae4e;
	}
	.answers {
		max-width: 860px;
		margin: auto;
		padding: 24px 36px 26px;
		border-radius: 28px;
	}
	.answers h2 {
		margin-bottom: 12px;
		text-align: center;
	}
	details {
		border-bottom: 2px solid #f1dcb4;
	}
	details:last-child {
		border: 0;
	}
	summary {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
		min-height: 58px;
		font-size: 20px;
		font-weight: 700;
		line-height: 1.3;
		color: #6e0f3a;
		cursor: pointer;
		list-style: none;
	}
	summary::-webkit-details-marker {
		display: none;
	}
	summary:hover {
		color: #b01550;
	}
	summary:focus-visible {
		outline: 3px solid #5c0a30;
		outline-offset: 2px;
		border-radius: 8px;
	}
	summary svg {
		flex: none;
		width: 24px;
		fill: none;
		stroke: #bf953f;
		stroke-width: 3;
		stroke-linecap: round;
		stroke-linejoin: round;
		transition: transform 0.2s ease;
	}
	[open] svg {
		transform: rotate(180deg);
	}
	details p {
		max-width: 40em;
		margin: 0;
		padding-bottom: 16px;
	}

	/* The cloth hangs in front of the paper: the shares are those of BoothForm.svelte */
	.last {
		max-width: 920px;
		margin: 56px auto 0;
	}
	.last picture {
		position: relative;
		z-index: 1;
		display: block;
		width: calc(100% + 16px);
		margin: 0 -8px -7.3%;
		pointer-events: none;
	}
	.last picture img {
		display: block;
		width: 100%;
		height: auto;
	}
	.door {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 44px;
		padding: calc(6% + 34px) 30px 34px;
		border-radius: 6px 6px 28px 28px;
		text-align: center;
	}
	.balloon {
		width: 120px;
		height: auto;
	}
	.door p {
		max-width: 26em;
		margin: 6px 0 18px;
		text-wrap: balance;
	}
	.door .others {
		display: flex;
		flex-direction: column;
		align-items: center;
		margin: 16px 0 0;
	}
	.others a {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 5px;
		color: #b01550;
	}
	.others :global(svg) {
		width: 24px;
	}

	@media (max-width: 1000px) {
		.tray:nth-child(n) {
			grid-column: 1 / -1;
		}
		ol {
			grid-template-columns: none;
			gap: 0;
			max-width: 560px;
			margin-inline: auto;
			text-align: right;
		}
		/* The string hangs down along the right side */
		ol li {
			min-height: 104px;
			padding-block-end: 26px;
			padding-inline-start: 82px;
		}
		.bead {
			position: absolute;
			top: 0;
			right: 0;
			width: 60px;
			height: 60px;
			font-size: 32px;
		}
		ol li:not(:last-child)::before {
			top: 63px;
			right: 21px;
			bottom: 1px;
			left: auto;
			width: 18px;
			height: auto;
			background-size: 24px 24px;
			background: radial-gradient(
					circle at 8px 7px,
					#fff 0,
					#fff3ef 3px,
					#f3cdd6 6.5px,
					#c98399 8.4px,
					rgba(201, 131, 153, 0) 9px
				)
				0 0 / 18px 18px no-repeat round;
		}
		.fit {
			grid-template-columns: minmax(0, 1fr);
		}
	}
	@media (max-width: 699px) {
		main {
			font-size: 17px;
		}
		.wrap {
			width: calc(100% - 28px);
		}
		.lead {
			font-size: 18px;
		}
		.counter {
			padding-block: 38px 46px;
		}
		.trays {
			gap: 16px;
			margin-top: 24px;
		}
		.tray {
			padding: 14px 14px 18px;
			border-radius: 20px;
			text-align: center;
		}
		.tray:first-child img {
			width: 84px;
		}
		.words img {
			width: 62px;
		}
		.looks,
		.how,
		.questions {
			padding-block: 40px 50px;
		}
		.title-paper {
			padding: 14px 20px 16px;
		}
		/* One under the other, each a little to the other side */
		.frames {
			grid-template-columns: none;
			gap: 26px;
			margin-top: 28px;
		}
		.frames li {
			width: 82%;
		}
		.frames li:nth-child(even) {
			margin-inline-start: auto;
		}
		.bows {
			grid-template-columns: 1fr 1fr;
			gap: 22px 14px;
			margin-top: 40px;
		}
		.bows .title-paper {
			grid-column: 1 / -1;
		}
		.bows .studio-arch {
			padding: 6px;
		}
		.fit {
			margin-top: 34px;
			padding: 20px 16px 22px;
		}
		.tape {
			padding-inline: 4px;
		}
		.ticks {
			padding-inline: 5px;
		}
		.ticks span {
			width: 20px;
		}
		.ticks span:nth-child(even) {
			color: transparent;
		}
		.answers {
			padding: 20px 18px 14px;
		}
		summary {
			font-size: 18px;
		}
		.last picture {
			margin-bottom: -15%;
		}
		.door {
			flex-direction: column;
			gap: 6px;
			padding: calc(13% + 20px) 18px 24px;
		}
		.balloon {
			width: 84px;
		}
		.door .shop-gold {
			width: 100%;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		summary svg {
			transition: none;
		}
	}
</style>
