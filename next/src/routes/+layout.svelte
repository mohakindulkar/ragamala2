<script>
	import '../app.css';
	import { tick } from 'svelte';
	import { onNavigate } from '$app/navigation';
	let { children } = $props();

	// Between the music room and the scan page the painting itself travels across.
	onNavigate((nav) => {
		const routes = [nav.from?.route.id, nav.to?.route.id];
		if (!document.startViewTransition || !routes.includes('/scan') || !routes.includes('/room')) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		return new Promise((resolve) => {
			const change = document.startViewTransition(async () => {
				resolve();
				await nav.complete;
				await tick();
			});
			change.ready.catch(() => {}); // skipped transitions still navigate
		});
	});
</script>

{@render children()}

<style>
	:global(::view-transition-group(folio)) { animation-duration: 0.75s; animation-timing-function: cubic-bezier(0.6, 0, 0.2, 1); }
</style>
