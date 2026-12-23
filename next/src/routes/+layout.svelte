<script>
	import '../app.css';
	import { onMount, tick } from 'svelte';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import Tongue from '$lib/Tongue.svelte';
	import { recall } from '$lib/tongue.svelte.js';
	let { children } = $props();

	onMount(recall);
	const room = $derived(page.route.id === '/room');
	const home = $derived(page.route.id === '/');

	// Between the music room and the scan page the painting itself travels across.
	let moving = false;
	onNavigate((nav) => {
		const routes = [nav.from?.route.id, nav.to?.route.id];
		if (moving || !document.startViewTransition || !routes.includes('/scan') || !routes.includes('/room')) return;
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		moving = true;
		return new Promise((resolve) => {
			const change = document.startViewTransition(async () => {
				resolve();
				await nav.complete.catch(() => {}); // Back was pressed before it finished
				await tick();
			});
			change.ready.catch(() => {}); // skipped transitions still navigate
			change.finished.finally(() => { moving = false; });
		});
	});
</script>

{@render children()}
<div class="corner" class:room class:upward={room} class:home inert={!!(page.state.family || page.state.zoom)}><Tongue /></div>

<style>
	.corner { position: fixed; z-index: 1; top: 1rem; right: 1rem; }
	.home { top: calc(var(--frame) + 0.6rem); right: calc(var(--frame) + 0.75rem); }
	/* On a phone the room's top edge is full, so the button sits beside the raga's name and opens upwards. */
	@media (min-aspect-ratio: 1/1) { .upward :global(ul) { top: calc(100% + 0.4rem) !important; bottom: auto !important; } }
	@media (max-aspect-ratio: 1/1) {
		.corner { right: 0.4rem; top: 0.75rem; }
		.home { top: calc(var(--frame) + 0.4rem); right: calc(var(--frame) + 0.4rem); }
		.room { top: auto; bottom: 8.9rem; right: 1rem; }
	}
	:global(::view-transition-group(folio)) { animation-duration: 0.75s; animation-timing-function: cubic-bezier(0.6, 0, 0.2, 1); }
</style>
