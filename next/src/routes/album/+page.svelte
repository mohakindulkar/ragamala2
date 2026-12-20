<script>
	import { base } from '$app/paths';
	import Folio from '$lib/components/Folio.svelte';
	import { RAGAS } from '$lib/data/ragas.js';
	import { theme } from '$lib/theme.svelte.js';
	import { playRecording, player } from '$lib/audio/player.svelte.js';

	$effect(() => { theme.raga = null; });
	let hovered = $state(/** @type {string|null} */ (null));
</script>

<svelte:head><title>The album — Rāgamālā</title></svelte:head>

<section class="wrap head">
	<p class="eyebrow">The album · <span class="deva">चित्रावली</span></p>
	<h1>Seven folios</h1>
	<p class="muted">
		Six parent ragas, painted the way the Rajasthani ateliers imagined them, plus Todi, the ragini who charms the deer. Hover over a folio and it starts to move. Open it to listen, play its notes and meet its family.
	</p>
</section>

<section class="wrap grid">
	{#each RAGAS as r, i}
		<article class="item" style="--i:{i}" onmouseenter={() => (hovered = r.id)} onmouseleave={() => (hovered = null)}>
			<a href="{base}/raga/{r.id}/" class="link" aria-label="Open the folio of {r.name}">
				<Folio raga={r} alive={hovered === r.id} />
			</a>
			<div class="meta">
				<div>
					<h2><a href="{base}/raga/{r.id}/">{r.name}</a> <span class="deva">{r.deva}</span></h2>
					<p class="muted">{r.epithet} · {r.season.name} · {r.hourLabel.split('·')[0]}</p>
				</div>
				<button class="play" onclick={() => playRecording(r.id)} aria-label="Play {r.name}">
					{#if player.playing && player.current?.ragaId === r.id}
						<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
					{:else}
						<svg viewBox="0 0 24 24"><path d="M8 5.5v13a.6.6 0 0 0 .9.5l10.2-6.5a.6.6 0 0 0 0-1L8.9 5a.6.6 0 0 0-.9.5z" /></svg>
					{/if}
				</button>
			</div>
		</article>
	{/each}
</section>

<style>
	.head { padding: clamp(2rem, 5vw, 4rem) 0 2rem; max-width: 52rem; }
	h1 { font-size: var(--step-5); margin: 0.3rem 0 1rem; }
	.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr)); gap: clamp(1.5rem, 3vw, 3rem) clamp(1.2rem, 2.5vw, 2.5rem); padding-bottom: 3rem; }
	.item { animation: rise 0.8s var(--ease) both; animation-delay: calc(var(--i) * 70ms); }
	@keyframes rise { from { opacity: 0; transform: translateY(24px); } }
	.link { display: block; transition: transform 0.5s var(--ease); }
	.item:hover .link { transform: translateY(-6px); }
	.meta { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-top: 1rem; }
	h2 { font-size: 1.9rem; }
	h2 a { text-decoration: none; }
	h2 .deva { font-family: 'Tiro Devanagari Hindi'; font-size: 0.6em; color: var(--accent); }
	.meta p { margin: 0.2rem 0 0; font-size: 0.88rem; }
	.play { width: 46px; height: 46px; flex: none; border-radius: 50%; border: 1.5px solid var(--ink); background: transparent; display: grid; place-items: center; cursor: pointer; transition: 0.2s; }
	.play:hover { background: var(--accent); border-color: var(--accent); color: #fff8ec; }
	.play svg { width: 18px; fill: currentColor; }
</style>
