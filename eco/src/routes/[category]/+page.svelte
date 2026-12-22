<script>
	import { Head } from 'svead';
	import CategoryRoom from '$lib/comonents/shop/CategoryRoom.svelte';
	import { photoOf } from '$lib/comonents/shop/shop.js';

	let { data } = $props();

	const category = $derived(data.category);
	const name = $derived(category.attributes.name?.trim() || 'תכשיטים');
	const pieces = $derived(
		(category.attributes.items?.data ?? []).map(({ id, attributes }) => ({
			name: attributes.name?.trim() || name,
			href: `/${category.id}/${id}`,
			price: attributes.price,
			photo: photoOf(attributes.img1?.data)
		}))
	);
</script>

<Head
	title="{name} | BarB עיצוב אישי ואומנות בטבריה"
	description="{name} בעבודת יד ובהתאמה אישית מהסטודיו של ברבי בטבריה."
	canonical="https://barbracha.vercel.app/{category.id}"
/>

{#key category.id}
	<CategoryRoom {name} {pieces} />
{/key}
