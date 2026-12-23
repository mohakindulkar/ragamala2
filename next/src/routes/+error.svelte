<script>
	import { base } from '$app/paths';
</script>

<svelte:head><title>Page not found | Rāgamālā</title></svelte:head>

<main>
	<h1>This page isn’t here</h1>
	<a class="forward" href="{base}/">Go to the start</a>
</main>

<style>
	main { min-height: 100dvh; display: grid; place-content: center; justify-items: center; gap: 1.5rem; padding: 1.5rem; }
	h1 { font-size: 2.5rem; text-align: center; }
</style>
