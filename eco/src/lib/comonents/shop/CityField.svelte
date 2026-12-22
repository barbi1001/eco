<script>
	/**
	 * The place an order goes to. Typing suggests names from the list, but anything can be
	 * written: a new neighbourhood or an address abroad is not on it.
	 */
	import { onMount } from 'svelte';

	/**
	 * @type {{
	 *   value?: string,
	 *   id: string,
	 *   invalid?: boolean,
	 *   describedby?: string
	 * }}
	 */
	let { value = $bindable(''), id, invalid = false, describedby } = $props();

	const MOST = 5;
	/** Most orders go to these, so they are suggested before small places that start the same. */
	const LARGE = new Set([
		'ירושלים',
		'תל אביב - יפו',
		'חיפה',
		'ראשון לציון',
		'פתח תקווה',
		'אשדוד',
		'נתניה',
		'באר שבע',
		'בני ברק',
		'חולון',
		'רמת גן',
		'אשקלון',
		'רחובות',
		'בת ים',
		'בית שמש',
		'כפר סבא',
		'הרצליה',
		'חדרה',
		'מודיעין-מכבים-רעות',
		'לוד',
		'רמלה',
		'רעננה',
		'נצרת',
		'גבעתיים',
		'הוד השרון',
		'קרית אתא',
		'קרית גת',
		'נהריה',
		'עפולה',
		'טבריה',
		'צפת',
		'כרמיאל',
		'אילת',
		'עכו',
		'רמת השרון',
		'ראש העין',
		'יבנה',
		'נס ציונה',
		'דימונה',
		'קרית שמונה'
	]);

	let box = $state();
	/** every name, next to the form of it that is compared with what was typed */
	let cities = $state.raw([]);
	let typing = $state(false);
	let active = $state(-1);

	/** Quotes, hyphens and a doubled yod are written differently by everyone. */
	const plain = (text) =>
		text
			.replace(/["'׳״’`]/g, '')
			.replace(/[-־–()]/g, ' ')
			.replace(/יי/g, 'י')
			.replace(/\s+/g, ' ')
			.trim();

	onMount(async () => {
		const { default: names } = await import('$lib/data/cities.json');
		cities = names
			.map((name) => ({ name, plain: plain(name) }))
			.sort((a, b) => LARGE.has(b.name) - LARGE.has(a.name) || a.name.length - b.name.length);
	});

	const found = $derived.by(() => {
		const typed = plain(value);
		if (!typing || !typed) return [];
		const starts = cities.filter((city) => city.plain.startsWith(typed));
		const inside = cities.filter((city) => city.plain.includes(` ${typed}`));
		const all = [...new Set([...starts, ...inside])];
		return all.length === 1 && all[0].name === value ? [] : all.slice(0, MOST);
	});
	const open = $derived(found.length > 0);

	$effect(() => {
		// On a phone the keyboard covers the lower half, where the names have just appeared.
		if (open && matchMedia('(max-width: 799px)').matches) {
			box.scrollIntoView({ block: 'start', behavior: 'smooth' });
		}
	});

	function input() {
		typing = true;
		active = -1;
	}
	function choose(name) {
		value = name;
		typing = false;
		active = -1;
	}
	function key(event) {
		if (!open) return;
		if (event.key === 'ArrowDown') active = (active + 1) % found.length;
		else if (event.key === 'ArrowUp') active = (active <= 0 ? found.length : active) - 1;
		else if (event.key === 'Enter' && active >= 0) choose(found[active].name);
		else if (event.key === 'Escape') typing = false;
		else return;
		event.preventDefault(); // Enter must not send the form, nor Escape close it
	}
</script>

<div bind:this={box} class="city">
	<input
		{id}
		type="text"
		name="city"
		role="combobox"
		autocomplete="address-level2"
		enterkeyhint="next"
		aria-required="true"
		aria-autocomplete="list"
		aria-expanded={open}
		aria-controls="{id}-list"
		aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined}
		aria-invalid={invalid}
		aria-describedby={describedby}
		bind:value
		oninput={input}
		onkeydown={key}
		onblur={() => (typing = false)}
	/>
	<ul id="{id}-list" role="listbox" aria-label="יישובים" hidden={!open}>
		{#each found as { name }, i (name)}
			<!-- The keyboard reaches these from the field itself -->
			<!-- svelte-ignore a11y_click_events_have_key_events -->
			<li
				id="{id}-{i}"
				role="option"
				aria-selected={i === active}
				onpointerdown={(event) => event.preventDefault()}
				onclick={() => choose(name)}
			>
				{name}
			</li>
		{/each}
	</ul>
</div>

<style>
	.city {
		position: relative;
		scroll-margin-top: 44px;
	}
	ul {
		position: absolute;
		z-index: 3;
		top: calc(100% + 6px);
		inset-inline: 0;
		margin: 0;
		padding: 6px;
		border: 2px solid #d9ae4e;
		border-radius: 15px;
		background: #fff;
		box-shadow: 0 12px 30px rgba(110, 15, 58, 0.28);
		list-style: none;
	}
	li {
		display: flex;
		align-items: center;
		min-height: 44px;
		padding: 4px 12px;
		border-radius: 10px;
		font-size: 17px;
		color: #5c0a30;
		cursor: pointer;
	}
	li:hover,
	li[aria-selected='true'] {
		background: #ffe0ea;
	}
	ul[hidden] {
		display: none;
	}
	/* Phones: the names push the rest down, so there is always room to scroll them into view */
	@media (max-width: 799px) {
		ul {
			position: static;
			margin-top: 6px;
		}
	}
</style>
