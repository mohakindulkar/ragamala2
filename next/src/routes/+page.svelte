<script>
	import { base } from '$app/paths';
	import { onMount } from 'svelte';
	import { RAGAS, ragaForToday } from '$lib/ragas.js';
	import { media, sound, playSeason, stop, stopSeason } from '$lib/sound.svelte.js';

	let now = $state.raw(RAGAS[0]);
	let ready = $state(false);

	onMount(() => {
		stop();
		now = ragaForToday();
		ready = true;
		return stopSeason;
	});

	/** @param {typeof RAGAS[number]} r */
	function choose(r) {
		now = r;
		playSeason(r.season);
	}
</script>

<svelte:head><title>Rāgamālā, a garland of ragas</title></svelte:head>

<!-- Laid out like the folios themselves: inscription band, painting, vermilion border. -->
<main class:ready>
	<header>
		<h1>Rāgamālā</h1>
		<p>Every season has its raga. {now.season}, {now.english}, belongs to {now.name}.</p>
		<a class="forward" href="{base}/room/?raga={now.id}">Enter the music room</a>
	</header>

	<div class="painting">
		{#each RAGAS as r (r.id)}
			{#if ready && r === now}
				<img src={media(`img/${r.image}.webp`)} alt="Painting of {r.season}, {r.english}" style:object-position="{r.focus} 35%" />
			{/if}
		{/each}
		{#if sound.season}<button class="hush" onclick={stopSeason}>Stop sound</button>{/if}
	</div>

	<div class="seasons" role="group" aria-label="Choose a season">
		{#each RAGAS as r (r.id)}
			<button aria-pressed={ready && r === now} onclick={() => choose(r)}>{r.season}</button>
		{/each}
	</div>
</main>

<style>
	main {
		height: 100dvh; min-height: 21rem;
		display: grid; grid-template-rows: auto 1fr auto;
		background: var(--haldi);
		border: clamp(8px, 1.2vw, 16px) solid var(--sindoor);
	}
	header {
		display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 0.75rem clamp(1.25rem, 3.5vw, 3.5rem);
		padding: clamp(0.9rem, 2.2vh, 1.6rem) clamp(1rem, 2.5vw, 2.5rem);
	}
	h1 { font-size: clamp(3rem, 6vw, 5.75rem); line-height: 1; padding-top: 0.12em; }
	header p { font-size: clamp(1.125rem, 1.6vw, 1.5rem); max-width: 26em; opacity: 0; }
	.ready header p { opacity: 1; }

	.painting { position: relative; min-height: 0; border-block: 3px solid var(--ink); background: #4b5a4a; overflow: hidden; }
	.painting img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; animation: arrive 0.7s ease-out; }
	@keyframes arrive { from { opacity: 0; } }
	.hush { position: absolute; right: 1rem; bottom: 1rem; padding: 0.5em 1em; background: var(--milk); border-radius: 4px; }

	.seasons { display: grid; grid-template-columns: repeat(6, 1fr); }
	.seasons button { font-family: var(--display); padding: 0.75rem 0.25rem; font-size: clamp(1.125rem, 1.7vw, 1.5rem); transition: background 0.15s; }
	.seasons button:hover { background: #e9b94c; }
	.seasons button[aria-pressed='true'] { background: var(--ink); color: var(--milk); }
	.seasons button:focus-visible { outline-offset: -4px; box-shadow: none; }

	@media (max-width: 900px) and (orientation: portrait) {
		header { grid-template-columns: 1fr; }
		.seasons { grid-template-columns: repeat(3, 1fr); }
	}
</style>
