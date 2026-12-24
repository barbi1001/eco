<script lang="ts">
	/** The jewel is ready: what it is made of, what it costs and a picture to keep. */
	import type { JewelryTemplate } from '$lib/types/jewelry';
	import type { Line } from './receipt';

	let {
		template,
		lines,
		wrist,
		name,
		holes,
		onpicture,
		onback
	}: {
		template: JewelryTemplate;
		lines: Line[];
		/** in centimetres, for a bracelet */
		wrist?: number;
		name: string;
		/** places for beads that stayed empty */
		holes: number;
		onpicture: () => Promise<void>;
		onback: () => void;
	} = $props();

	let saving = $state(false);
	async function save() {
		if (saving) return;
		saving = true;
		await onpicture();
		saving = false;
	}
</script>

<div class="content">
	<h2 class="shop-title">כזה הוא יוצא</h2>
	<p>
		{template.name}{#if wrist}, להיקף יד של <bdi>{wrist}</bdi> ס"מ{/if}{#if name.trim()}, עם הכיתוב
			<bdi><strong>{name.trim()}</strong></bdi>{/if}.
	</p>
	<div class="studio-pearls" aria-hidden="true"></div>
	<ul>
		<li><span>בסיס התכשיט</span> <span>₪{template.basePrice}</span></li>
		{#each lines as { name, count, price }}
			<li>
				<span>{name}{count > 1 ? ` × ${count}` : ''}</span> <span>₪{price * count}</span>
			</li>
		{/each}
	</ul>
	{#if holes}
		<p class="note">
			{holes === 1 ? 'נשאר מקום ריק אחד' : `נשארו ${holes === 2 ? 'שני' : holes} מקומות ריקים`} על התכשיט.
			<button type="button" onclick={onback}>להשלים אותם</button>
		</p>
	{/if}
	<div class="tools">
		<button type="button" class="studio-soft" onclick={onback}>לשנות משהו</button>
		<button type="button" class="studio-soft" onclick={save} aria-disabled={saving}>
			<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" /></svg>
			לשמור תמונה
		</button>
	</div>
</div>

<style>
	.content {
		flex: 1;
		min-height: 0;
		padding: 14px 2px;
		overflow: hidden auto;
	}
	h2 {
		font-size: 36px;
	}
	p {
		margin: 2px 0 10px;
		font-size: 17px;
		line-height: 1.5;
	}
	ul {
		margin: 10px 0 0;
		padding: 0;
		list-style: none;
	}
	li {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		padding: 6px 2px;
		border-bottom: 1px dashed #ecd3a0;
		font-size: 17px;
	}
	li span:last-child {
		font-weight: 600;
		white-space: nowrap;
	}
	.note {
		margin: 14px 0 0;
		padding: 8px 14px;
		border: 2px solid #ecd3a0;
		border-radius: 14px;
		background: #fff6dc;
	}
	.note button {
		min-height: 32px;
		font-weight: 700;
		text-decoration: underline;
		text-underline-offset: 4px;
		color: #b01550;
	}
	.tools {
		display: flex;
		flex-wrap: wrap;
		gap: 10px;
		margin-top: 16px;
	}
	@media (max-aspect-ratio: 9/10), (max-width: 799px) {
		.content {
			padding: 8px 2px;
		}
		h2 {
			font-size: 27px;
		}
		p,
		li {
			font-size: 16px;
		}
		p {
			margin-bottom: 6px;
			line-height: 1.4;
		}
		ul {
			margin-top: 4px;
		}
		li {
			padding-block: 4px;
		}
		.tools {
			margin-top: 10px;
		}
	}
</style>
