<script lang="ts">
	/**
	 * The jewelry designer. First the jewel is chosen in the gallery; then it is put together
	 * in the 3D room, where the summary and the order form are as well.
	 */
	import { onMount } from 'svelte';
	import { Head } from 'svead';
	import { DesignStep, type JewelryTemplate } from '$lib/types/jewelry';
	import { componentsApi, templatesApi } from '$lib/api/strapiClient';
	import {
		availableComponents,
		availableTemplates,
		braceletConfiguration,
		currentStep,
		designerNotice,
		designState,
		isDesignComplete,
		jewelryDesignerActions as actions,
		saveFailed,
		selectedTemplate,
		totalPrice
	} from '$lib/stores/jewelryDesigner';
	import { isBracelet, slotsOf } from '$lib/utils/jewelLayout';
	import { takeWish, type Wish } from '$lib/utils/designMemory';
	import '$lib/comonents/shop/controls.css';
	import '$lib/comonents/shop/studio.css';
	import TemplateGallery from '$lib/components/jewelry/TemplateGallery.svelte';
	import DesignerRoom from '$lib/components/jewelry/DesignerRoom.svelte';
	import DesignerSteps from '$lib/components/jewelry/DesignerSteps.svelte';
	import BenchPanel from '$lib/components/jewelry/BenchPanel.svelte';
	import ReceiptPanel from '$lib/components/jewelry/ReceiptPanel.svelte';
	import JewelOrder from '$lib/components/jewelry/JewelOrder.svelte';
	import { receiptOf } from '$lib/components/jewelry/receipt';
	import { portrait, takePieces, takeTemplates } from '$lib/components/jewelry/pictures.svelte';

	/* ---------- the catalogue ---------- */
	let loading = $state(true);
	let noTemplates = $state(false);
	let noComponents = $state(false);

	async function loadTemplates() {
		loading = true;
		noTemplates = false;
		try {
			$availableTemplates = await templatesApi.getAll();
		} catch (error) {
			console.error('The templates were not loaded', error);
			noTemplates = true;
		} finally {
			loading = false;
		}
	}
	async function loadComponents() {
		noComponents = false;
		try {
			$availableComponents = await componentsApi.getAll();
		} catch (error) {
			console.error('The components were not loaded', error);
			noComponents = true;
		}
	}
	const load = async () => {
		await Promise.all([loadTemplates(), loadComponents()]);
	};

	onMount(() => {
		start();
		return () => actions.clearNotice();
	});
	async function start() {
		const wish = takeWish();
		if (wish) {
			await load();
			if (fulfil(wish)) return;
		}
		const [{ restored, droppedCount }] = await Promise.all([
			actions.loadFromLocalStorage(),
			wish || load()
		]);
		if (!restored) return;
		// Nothing was put on it yet: it opens like the first time.
		if (!placed.size) return go(DesignStep.TEMPLATE_SELECTION);
		actions.setNotice({
			level: 'info',
			message: droppedCount
				? 'העיצוב שלך חיכה כאן. חלק מהחרוזים כבר לא במלאי, ואפשר לבחור אחרים במקומם'
				: 'העיצוב שלך חיכה כאן, אפשר להמשיך'
		});
	}

	/** Strings what was tried on the landing page on the first bracelet of the catalogue. */
	function fulfil({ text, bead }: Wish): boolean {
		const template = $availableTemplates.find(isBracelet);
		const beads = $availableComponents.find(({ name }) => name === bead);
		if (!template || !beads) return false;
		actions.resetDesign();
		actions.selectTemplate(template);
		actions.writeName(text);
		actions.fillWith(beads);
		go(DesignStep.CUSTOMIZATION);
		return true;
	}

	/* ---------- the design ---------- */
	const template = $derived($selectedTemplate);
	const placed = $derived($designState.selectedComponents);
	const round = $derived(Boolean(template && isBracelet(template)));
	const wrist = $derived($braceletConfiguration?.wristCircumference ?? 17);
	const name = $derived($braceletConfiguration?.customText ?? '');
	const slots = $derived(template ? slotsOf(template, placed, wrist) : []);
	const lines = $derived(receiptOf(placed.values()));
	const holes = $derived(slots.filter(({ id, type }) => type === 'bead' && !placed.has(id)).length);

	let tab = $state<'pieces' | 'name' | 'size'>('pieces');
	let picked = $state<string>();
	/** The place that is being filled: the one that was pressed, or else the first empty one. */
	const selected = $derived(
		(slots.find(({ id }) => id === picked) ?? slots.find(({ id }) => !placed.has(id)) ?? slots[0])
			?.id
	);

	/** A place was pressed on the jewel: what fits it is on the first tab. */
	function press(id: string) {
		picked = id;
		tab = 'pieces';
	}

	/* ---------- the steps ---------- */
	const inRoom = $derived(
		template &&
			[DesignStep.CUSTOMIZATION, DesignStep.PREVIEW, DesignStep.ORDER, DesignStep.SUCCESS].includes(
				$currentStep
			)
	);
	const designing = $derived($currentStep === DesignStep.CUSTOMIZATION);
	/** Pressing "order" opens the form in front of the room; it stays for the thank-you. */
	const ordering = $derived(
		$currentStep === DesignStep.ORDER || $currentStep === DesignStep.SUCCESS
	);

	$effect(() => {
		if (!inRoom && $availableTemplates.length && $availableComponents.length) {
			takeTemplates($availableTemplates, $availableComponents);
		}
	});
	$effect(() => {
		if (inRoom && $availableComponents.length) {
			takePieces($availableComponents.filter(({ isLetterBead }) => !isLetterBead));
		}
	});

	function go(step: DesignStep) {
		actions.setStep(step);
		window.scrollTo(0, 0);
	}
	function choose(chosen: JewelryTemplate) {
		actions.selectTemplate(chosen);
		// Every place of a drawn jewel has its bead: it is easier to change a bow than to make one.
		if (!isBracelet(chosen)) actions.autoPopulateWithDefaults();
		picked = undefined;
		tab = 'pieces';
		go(DesignStep.CUSTOMIZATION);
	}
	function finish() {
		if (!placed.size) {
			actions.setNotice({ level: 'warning', message: 'התכשיט עוד ריק. בוחרים חרוז אחד ומתחילים' });
		} else if (!$isDesignComplete) {
			const missing = slots.find(({ id, required }) => required && !placed.has(id));
			picked = missing?.id;
			actions.setNotice({ level: 'warning', message: 'חסר עוד חרוז במקום המסומן' });
		} else go(DesignStep.PREVIEW);
	}

	let picture = $state.raw(Promise.resolve(''));
	$effect(() => {
		if ($currentStep === DesignStep.PREVIEW || $currentStep === DesignStep.ORDER) {
			if (template) picture = portrait({ template, placed, wrist });
		}
	});
	async function savePicture() {
		const url = await picture;
		if (!url) {
			actions.setNotice({ level: 'warning', message: 'התמונה לא נשמרה. אפשר לצלם את המסך' });
			return;
		}
		Object.assign(document.createElement('a'), {
			href: url,
			download: 'ברבי-העיצוב-שלי.jpg'
		}).click();
	}

	function sent() {
		actions.setStep(DesignStep.SUCCESS);
		actions.clearLocalStorage();
	}
	function closeOrder() {
		if ($currentStep !== DesignStep.SUCCESS) return go(DesignStep.PREVIEW);
		actions.resetDesign();
		picked = undefined;
		window.scrollTo(0, 0);
	}
</script>

<Head
	title="עיצוב תכשיטים אישי אונליין | ברבי עיצובים – טבריה, צפון ישראל"
	description="עצבי תכשיט ייחודי בהתאמה אישית עם המעצבת האינטראקטיבית של ברבי עיצובים בטבריה. בחרי תבנית, התאימי רכיבים ויצרי צמיד או תכשיט מושלם – בסטודיו בצפון ישראל."
	canonical="https://barbracha.vercel.app/customjewelry"
	openGraph={{
		title: 'עיצוב תכשיטים אישי אונליין | ברבי עיצובים – טבריה, צפון ישראל',
		description:
			'עצבי תכשיט ייחודי בהתאמה אישית – בחרי תבנית, התאימי רכיבים ויצרי צמיד מושלם. מעצבת התכשיטים האינטראקטיבית של ברבי עיצובים, סטודיו בטבריה, צפון ישראל.',
		url: 'https://barbracha.vercel.app/customjewelry',
		siteName: 'ברבי עיצובים',
		image: {
			url: 'https://res.cloudinary.com/barb1/image/upload/v1672529650/%D7%A6%D7%99%D7%9C%D7%95%D7%9D_%D7%9E%D7%A1%D7%9A_20221108_142006_tmkrfo.png',
			width: 1080,
			height: 1080,
			alt: 'מעצבת תכשיטים אישית אונליין – ברבי עיצובים טבריה צפון ישראל'
		}
	}}
/>

<svelte:head>
	<link rel="preload" href="/MakabiYG.ttf" as="font" type="font/ttf" crossorigin="anonymous" />
</svelte:head>

<main class="designer shop">
	{#if inRoom && template}
		<DesignerRoom {template} {placed} {wrist} {selected} onselect={designing ? press : undefined}>
			<DesignerSteps step={ordering ? DesignStep.ORDER : $currentStep} onstep={go} />
			<h1 class="sr-only">{designing ? 'עיצוב' : 'סיכום'}: {template.name}</h1>
			{#if designing}
				<BenchPanel
					{template}
					components={$availableComponents}
					failed={noComponents}
					onretry={loadComponents}
					{slots}
					{placed}
					{selected}
					{wrist}
					{name}
					bind:tab
					onselect={(id) => (picked = id)}
				/>
			{:else}
				<ReceiptPanel
					{template}
					{lines}
					wrist={round ? wrist : undefined}
					{name}
					{holes}
					onpicture={savePicture}
					onback={() => go(DesignStep.CUSTOMIZATION)}
				/>
			{/if}
			<div class="pay">
				<p>סך הכול <strong aria-live="polite">₪{$totalPrice.toLocaleString('he-IL')}</strong></p>
				{#if designing}
					<button type="button" class="shop-gold" onclick={finish}>לסיכום</button>
				{:else}
					<button type="button" class="shop-gold" onclick={() => go(DesignStep.ORDER)}>
						להזמנה
					</button>
				{/if}
			</div>
		</DesignerRoom>

		{#if ordering}
			<JewelOrder
				{template}
				{lines}
				configuration={$designState.designData}
				wrist={round ? wrist : undefined}
				{name}
				total={$totalPrice}
				{picture}
				onsent={sent}
				onclose={closeOrder}
			/>
		{/if}
	{:else}
		<TemplateGallery
			templates={$availableTemplates}
			{loading}
			failed={noTemplates}
			chosen={placed.size ? template?.id : undefined}
			onchoose={choose}
			onretry={load}
		/>
	{/if}

	<div class="notices" class:beside={inRoom} role="status">
		{#if $designerNotice}
			<p class="shop-paper">{$designerNotice.message}</p>
		{/if}
		{#if $saveFailed}
			<p class="shop-paper">
				העיצוב לא נשמר בדפדפן. אפשר להמשיך, רק לא לסגור את הדף.
				<button type="button" onclick={() => ($saveFailed = false)}>הבנתי</button>
			</p>
		{/if}
	</div>
</main>

<style>
	.designer {
		color: #5c0a30;
		font-family: 'Heebo', Arial, sans-serif;
		font-size: 17px;
		line-height: 1.5;
	}

	/* The price and the way on stay in view under whatever the paper shows */
	.pay {
		display: flex;
		flex: none;
		align-items: center;
		justify-content: space-between;
		gap: 14px;
		margin-inline: -18px;
		padding: 10px 18px 14px;
		border-top: 2px solid #ecd3a0;
		border-radius: 0 0 23px 23px;
		background: #ffeaf1;
	}
	.pay p {
		margin: 0;
		font-size: 15px;
		line-height: 1.2;
		white-space: nowrap;
	}
	.pay strong {
		display: block;
		font-family: 'MakabiYG', 'Heebo', sans-serif;
		font-size: 34px;
		font-weight: 400;
		line-height: 1;
		color: #c2185b;
	}
	.pay .shop-gold {
		min-width: 0;
		padding-inline: 38px;
	}

	.notices {
		position: fixed;
		z-index: 5;
		top: calc(14px + env(safe-area-inset-top, 0px));
		right: 12px;
		left: 12px;
		display: grid;
		justify-items: center;
		gap: 8px;
		pointer-events: none;
	}
	.beside {
		right: calc(clamp(360px, 34vw, 490px) + 30px);
	}
	.notices p {
		max-width: 480px;
		margin: 0;
		padding: 8px 22px;
		border-radius: 22px;
		font-weight: 600;
		text-align: center;
		text-wrap: balance;
		pointer-events: auto;
		animation: drop 0.3s cubic-bezier(0.2, 0.9, 0.3, 1.2);
	}
	.notices button {
		min-height: 32px;
		padding: 0 6px;
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 4px;
		color: #b01550;
	}
	@keyframes drop {
		from {
			opacity: 0;
			transform: translateY(-14px);
		}
	}

	@media (max-aspect-ratio: 9/10), (max-width: 799px) {
		.pay {
			margin-inline: -12px;
			padding: 8px 16px calc(12px + env(safe-area-inset-bottom, 0px));
			border-radius: 0;
		}
		.pay strong {
			font-size: 28px;
		}
		.beside {
			right: 12px;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.notices p {
			animation: none;
		}
	}
</style>
