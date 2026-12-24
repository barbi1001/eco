<script lang="ts">
	/** The controls of the jewel: a tray with what fits the chosen place, the name, the size. */
	import type { JewelryComponent, JewelryTemplate } from '$lib/types/jewelry';
	import type { Slot } from '$lib/utils/jewelLayout';
	import { isBracelet } from '$lib/utils/jewelLayout';
	import { filterCompatibleComponents, isLetterBeadComponent } from '$lib/utils/jewelryHelpers';
	import { jewelryDesignerActions, roomForLetters } from '$lib/stores/jewelryDesigner';
	import PiecePicture from './PiecePicture.svelte';

	let {
		template,
		components,
		failed,
		onretry,
		slots,
		placed,
		selected,
		wrist,
		name,
		tab = $bindable('pieces'),
		onselect
	}: {
		template: JewelryTemplate;
		components: JewelryComponent[];
		failed: boolean;
		onretry: () => void;
		slots: Slot[];
		placed: Map<string, JewelryComponent>;
		selected?: string;
		wrist: number;
		name: string;
		tab?: 'pieces' | 'name' | 'size';
		onselect: (id: string) => void;
	} = $props();

	const round = $derived(isBracelet(template));

	/* ---------- the tray ---------- */
	const slot = $derived(slots.find(({ id }) => id === selected));
	const here = $derived(selected ? placed.get(selected) : undefined);
	const tray = $derived(
		slot
			? filterCompatibleComponents(components, slot.type, slot.size)
					.filter((piece) => !isLetterBeadComponent(piece))
					.sort((a, b) => Number(/פנינה/.test(b.material)) - Number(/פנינה/.test(a.material)))
			: []
	);
	const TITLES = {
		bead: 'איזה חרוז לשים כאן?',
		charm: 'איזה קסם לתלות כאן?',
		pendant: 'איזה תליון לתלות כאן?',
		chain: 'איזו שרשרת לשים כאן?'
	};
	/** The bead that was used last; it is the one that fills the rest. */
	let brush = $state<JewelryComponent>();
	const emptyBeads = $derived(slots.filter(({ id, type }) => type === 'bead' && !placed.has(id)));
	const filler = $derived(brush ?? components.find(({ material }) => /פנינה/.test(material)));

	function put(piece: JewelryComponent) {
		if (!slot) return;
		// Everything here follows the design, so this is what was there before it changed.
		const { id: place } = slot;
		const wasEmpty = !here;
		if (!jewelryDesignerActions.addComponentToPosition(place, piece)) return;
		if (piece.type === 'bead') brush = piece;
		if (!wasEmpty) return;
		// On to the next place that waits for something, around the string.
		const at = slots.findIndex(({ id }) => id === place);
		const next = [...slots.slice(at + 1), ...slots.slice(0, at)].find(({ id }) => !placed.has(id));
		if (next) onselect(next.id);
	}

	let sure = $state(false);
	function empty() {
		if (sure) jewelryDesignerActions.clearAll();
		sure = !sure;
	}

	/* ---------- the name ---------- */
	const letterPrice = $derived(components.find(isLetterBeadComponent)?.price);
	const longest = $derived(roomForLetters(wrist));
	let missing = $state<string[]>([]);
	const finals = $derived([...new Set(name.match(/[ךםןףץ]/g) ?? [])]);
	const PLAIN: Record<string, string> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
	const write = (event: Event) => {
		missing = jewelryDesignerActions.writeName((event.target as HTMLInputElement).value);
	};

	/* ---------- the size ---------- */
	const SIZES = [14, 15, 16, 17, 18, 19, 20];
	const measure = (size: number) => {
		if (size !== wrist) jewelryDesignerActions.updateWristSize(size);
	};
</script>

{#if round}
	<div class="tabs" role="tablist" aria-label="מה מעצבים">
		{#each [['pieces', 'חרוזים'], ['name', 'שם אישי'], ['size', 'מידה']] as const as [id, label]}
			<button
				type="button"
				role="tab"
				id="tab-{id}"
				aria-selected={tab === id}
				aria-controls="bench-{id}"
				onclick={() => (tab = id)}
			>
				{label}
				{#if id === 'size'}<small>{wrist}</small>{/if}
			</button>
		{/each}
	</div>
{/if}

<div
	class="content"
	id="bench-{tab}"
	role={round ? 'tabpanel' : undefined}
	aria-labelledby={round ? `tab-${tab}` : undefined}
>
	{#if tab === 'pieces'}
		{#if failed}
			<div class="failure" role="alert">
				<p>החרוזים לא נטענו. אולי החיבור לאינטרנט נקטע לרגע.</p>
				<button type="button" class="studio-soft" onclick={onretry}>לנסות שוב</button>
			</div>
		{:else if !components.length}
			<p class="hint" role="status">החרוזים בדרך…</p>
		{:else if slot}
			<h2>{TITLES[slot.type]}</h2>
			<ul class="tray">
				{#each tray as piece (piece.id)}
					<li>
						<button type="button" aria-pressed={piece.id === here?.id} onclick={() => put(piece)}>
							<span class="picture"><PiecePicture {piece} /></span>
							<span class="name">{piece.name.replace(/^(חרוז|קסם|תליון) /, '')}</span>
							<span class="price">₪{piece.price}</span>
						</button>
					</li>
				{:else}
					<li class="hint">אין כרגע מה לשים במקום הזה.</li>
				{/each}
			</ul>
			<div class="tools">
				{#if emptyBeads.length > 1 && filler}
					<button
						type="button"
						class="studio-soft fill"
						onclick={() => jewelryDesignerActions.fillWith(filler)}
					>
						<span class="picture"><PiecePicture piece={filler} /></span>
						למלא את השאר
					</button>
				{/if}
				{#if here}
					<button
						type="button"
						class="studio-soft"
						onclick={() => jewelryDesignerActions.removeComponentFromPosition(slot.id)}
					>
						להוריד
					</button>
				{/if}
				{#if placed.size > 1}
					<button type="button" class="link" onclick={empty} onblur={() => (sure = false)}>
						{sure ? 'בטוח? להוריד הכול' : 'להתחיל מחדש'}
					</button>
				{/if}
			</div>
		{/if}
	{:else if tab === 'name'}
		<label class="title" for="bench-text">מה לכתוב על הצמיד?</label>
		<input
			id="bench-text"
			type="text"
			value={name}
			maxlength={longest}
			placeholder="למשל: ברכה"
			autocomplete="off"
			enterkeyhint="done"
			aria-describedby="bench-text-hint"
			oninput={write}
			onkeydown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
		/>
		<p class="hint" id="bench-text-hint">
			עד {longest} אותיות, בעברית או באנגלית{letterPrice ? `. כל אות ₪${letterPrice}` : ''}.
		</p>
		{#if missing.length}
			<p class="warning" role="alert">אין חרוז בשביל {[...new Set(missing)].join(' ')}</p>
		{:else if finals.length}
			<p class="hint">
				לאותיות הסופיות אין חרוז משלהן:
				{finals.map((letter) => `${letter} נכתבת ${PLAIN[letter]}`).join(', ')}.
			</p>
		{/if}
	{:else}
		<label class="title" for="bench-size">
			היקף פרק היד <strong><bdi>{wrist}</bdi> ס"מ</strong>
		</label>
		<input
			id="bench-size"
			type="range"
			min="12"
			max="25"
			step="0.5"
			value={wrist}
			aria-valuetext="{wrist} סנטימטר"
			oninput={(event) => measure(Number(event.currentTarget.value))}
		/>
		<div class="sizes">
			{#each SIZES as size}
				<button type="button" aria-pressed={size === wrist} onclick={() => measure(size)}>
					{size}
				</button>
			{/each}
		</div>
		<p class="hint">
			כורכים סרט או חוט סביב פרק היד, במקום שבו הצמיד יושב, ומודדים אותו על סרגל. מרווח לנוחות ומקום
			לסוגר כבר מחושבים.
		</p>
	{/if}
</div>

<style>
	.tabs {
		display: flex;
		gap: 4px;
		margin-top: 8px;
		padding: 4px;
		border: 2px solid #ecd3a0;
		border-radius: 999px;
		background: #ffeaf1;
	}
	.tabs button {
		flex: 1;
		min-height: 44px;
		border-radius: 999px;
		font-size: 17px;
		font-weight: 600;
		white-space: nowrap;
		color: #8e1246;
	}
	.tabs [aria-selected='true'] {
		background: #b01550;
		box-shadow: 0 0 0 2px #d9ae4e;
		color: #fff8fb;
	}
	.tabs small {
		font-size: 14px;
	}

	.content {
		flex: 1;
		min-height: 0;
		padding: 12px 2px 14px;
		overflow: hidden auto;
	}
	h2,
	.title {
		display: block;
		margin: 0 0 10px;
		font-size: 19px;
		font-weight: 700;
		line-height: 1.3;
		color: #6e0f3a;
	}
	.title strong {
		float: left;
		color: #b01550;
	}

	.tray {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(112px, 1fr));
		gap: 8px;
		margin: 0;
		padding: 2px;
		list-style: none;
	}
	.tray button {
		display: flex;
		flex-direction: column;
		align-items: center;
		width: 100%;
		height: 100%;
		padding: 6px 4px 7px;
		border: 2px solid #f1dcb4;
		border-radius: 16px;
		background: #fff;
		line-height: 1.2;
		cursor: pointer;
		transition: transform 0.12s ease;
	}
	.tray button:hover {
		border-color: #d9ae4e;
		background: #ffeaf1;
	}
	.tray button:active {
		transform: scale(0.95);
	}
	.tray [aria-pressed='true'] {
		border-color: #b01550;
		box-shadow: 0 0 0 2px #f3dc8c;
	}
	.tray .picture {
		width: 70px;
		height: 70px;
	}
	.tray .name {
		margin-top: 4px;
		font-size: 15px;
		font-weight: 500;
		text-wrap: balance;
	}
	.price {
		margin-top: auto;
		font-size: 16px;
		font-weight: 700;
		color: #b01550;
	}

	.tools {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
		margin-top: 12px;
	}
	.fill .picture {
		width: 28px;
		height: 28px;
	}
	.link {
		min-height: 44px;
		padding: 0 10px;
		font-size: 15px;
		font-weight: 500;
		text-decoration: underline;
		text-underline-offset: 4px;
		color: #8e1246;
	}

	input[type='text'] {
		display: block;
		width: 100%;
		min-height: 54px;
		padding: 8px 18px;
		border: 2px solid #c06f8f;
		border-radius: 16px;
		background: #fff;
		font: inherit;
		font-size: 24px;
		font-weight: 600;
		color: #5c0a30;
	}
	input[type='text']:focus {
		border-color: #b01550;
		box-shadow: 0 0 0 4px #f3dc8c;
		outline: none;
	}
	input::placeholder {
		font-weight: 400;
		color: #8a4f69;
	}
	input[type='range'] {
		width: 100%;
		height: 44px;
		accent-color: #b01550;
	}
	.sizes {
		display: flex;
		gap: 6px;
		margin-top: 4px;
	}
	.sizes button {
		flex: 1;
		min-height: 44px;
		border: 2px solid #ecd3a0;
		border-radius: 14px;
		background: #fff;
		font-weight: 600;
		color: #8e1246;
	}
	.sizes [aria-pressed='true'] {
		border-color: #d9ae4e;
		background: #b01550;
		color: #fff8fb;
	}
	.hint,
	.warning {
		margin: 10px 0 0;
		font-size: 16px;
		line-height: 1.5;
		text-wrap: pretty;
	}
	.warning {
		font-weight: 600;
		color: #a8002f;
	}
	.failure p {
		margin: 0 0 12px;
	}

	/* On phones the tray is one row that slides, so that the jewel gets the room */
	@media (max-aspect-ratio: 9/10), (max-width: 799px) {
		.tabs {
			margin-top: 4px;
			padding: 3px;
		}
		.tabs button {
			min-height: 40px;
			font-size: 16px;
		}
		.content {
			flex: none;
			min-height: 212px;
			padding: 8px 0 8px;
		}
		h2,
		.title {
			margin-bottom: 6px;
			font-size: 17px;
		}
		.tray {
			grid-template-columns: none;
			grid-auto-columns: 84px;
			grid-auto-flow: column;
			margin-inline: -12px;
			padding: 3px 12px;
			overflow: auto hidden;
			overscroll-behavior-x: contain;
			scrollbar-width: none;
		}
		.tray .picture {
			width: 50px;
			height: 50px;
		}
		.tray .name {
			font-size: 13px;
		}
		.tools {
			margin-top: 8px;
		}
		.studio-soft {
			padding-inline: 14px;
			font-size: 15px;
		}
		.hint {
			margin-top: 8px;
			font-size: 15px;
			line-height: 1.4;
		}
	}
</style>
