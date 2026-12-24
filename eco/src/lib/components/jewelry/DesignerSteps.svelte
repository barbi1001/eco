<script lang="ts">
	/** The way back to the shop and the four steps, like beads on a string. */
	import { DesignStep } from '$lib/types/jewelry';

	let {
		step,
		onstep
	}: {
		step: DesignStep;
		/** a step that is already behind was pressed */
		onstep: (step: DesignStep) => void;
	} = $props();

	const STEPS = [
		{ id: DesignStep.TEMPLATE_SELECTION, name: 'תכשיט' },
		{ id: DesignStep.CUSTOMIZATION, name: 'עיצוב' },
		{ id: DesignStep.PREVIEW, name: 'סיכום' },
		{ id: DesignStep.ORDER, name: 'הזמנה' }
	];
	const current = $derived(
		Math.max(
			0,
			STEPS.findIndex(({ id }) => id === step)
		)
	);
</script>

<header>
	<a href="/" aria-label="חזרה לחנות">
		<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
	</a>
	<ol>
		{#each STEPS as { id, name }, i (id)}
			<li class:done={i < current} aria-current={i === current ? 'step' : undefined}>
				{#if i < current}
					<button type="button" onclick={() => onstep(id)}>
						<span class="bead" aria-hidden="true"></span>{name}
					</button>
				{:else}
					<span class="name"><span class="bead" aria-hidden="true"></span>{name}</span>
				{/if}
			</li>
		{/each}
	</ol>
</header>

<style>
	header {
		display: flex;
		align-items: center;
		gap: 6px;
		color: #8a4f69;
	}
	a {
		display: grid;
		flex: none;
		place-content: center;
		width: 44px;
		height: 44px;
		border-radius: 50%;
		color: #8e1246;
	}
	a:hover {
		background: #ffe0ea;
	}
	svg {
		width: 22px;
		fill: none;
		stroke: currentColor;
		stroke-width: 2.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	ol {
		position: relative;
		display: flex;
		flex: 1;
		justify-content: space-between;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	/* The string */
	ol::before {
		content: '';
		position: absolute;
		top: 12px;
		right: 12%;
		left: 12%;
		height: 2px;
		background: linear-gradient(90deg, #d9ae4e, #f3dc8c, #d9ae4e);
	}
	li {
		position: relative;
		flex: 1;
		text-align: center;
	}
	button,
	.name {
		display: inline-flex;
		flex-direction: column;
		align-items: center;
		gap: 1px;
		min-width: 56px;
		padding: 3px 4px 0;
		font-size: 14px;
		font-weight: 500;
		line-height: 1.3;
	}
	button {
		border-radius: 12px;
		color: #8e1246;
		cursor: pointer;
	}
	button:hover {
		text-decoration: underline;
		text-underline-offset: 4px;
	}
	[aria-current] {
		font-weight: 700;
		color: #6e0f3a;
	}
	[aria-current] .name {
		font-weight: 700;
	}
	.bead {
		width: 20px;
		height: 20px;
		border-radius: 50%;
		background: radial-gradient(circle at 36% 30%, #fff, #fff3ef 32%, #f3cdd6 66%, #c98399);
	}
	.done .bead {
		background: radial-gradient(circle at 36% 30%, #fffbe2, #f3d777 40%, #bf953f 78%, #8a6420);
	}
	[aria-current] .bead {
		background: radial-gradient(circle at 36% 30%, #ffc4d8, #e0246f 45%, #a30d4f 80%, #7c0c3c);
		box-shadow: 0 0 0 3px #f3dc8c;
	}
</style>
