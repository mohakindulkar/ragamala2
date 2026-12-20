<script>
	import '../app.css';
	import { onNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { base } from '$app/paths';
	import Nav from '$lib/components/Nav.svelte';
	import NowBar from '$lib/components/NowBar.svelte';
	import { theme, applyPalette } from '$lib/theme.svelte.js';
	import { RAGAS, SEASONS } from '$lib/data/ragas.js';

	// Runs in <head> before first paint, so a midnight raga never flashes in daylight colours.
	const palettes = Object.fromEntries(RAGAS.map((r) => [r.id, r.palette]));
	const seasonRagas = SEASONS.map((s) => s.raga);
	const boot = `<script>(function(){try{var P=${JSON.stringify(palettes)},S=${JSON.stringify(seasonRagas)};var m=new Date().getMonth();var i=m>=2&&m<=3?0:m>=4&&m<=5?1:m>=6&&m<=7?2:m>=8&&m<=9?3:m>=10?4:5;var x=(location.pathname.split('/raga/')[1]||'').split('/')[0];var p=P[P[x]?x:S[i]];var r=document.documentElement.style;for(var k in p)if(k!=='dark')r.setProperty('--'+k,p[k]);document.documentElement.dataset.dark=p.dark?'true':'false';}catch(e){}})()<\/script>`;

	let { children } = $props();

	$effect(() => applyPalette(theme.raga));

	onNavigate((navigation) => {
		if (!document.startViewTransition) return;
		return new Promise((resolve) => {
			document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
		});
	});
</script>

<svelte:head>
	<title>Rāgamālā — a garland of ragas</title>
	{@html boot}
</svelte:head>

<a class="skip" href="#main">Skip to content</a>
<Nav />
<main id="main">
	{@render children()}
</main>
<NowBar />

<footer class="colophon wrap">
	<div class="rule"></div>
	<div class="cols">
		<div>
			<p class="deva big">रागमाला</p>
			<p class="muted">A garland of ragas. Paintings, melodies, seasons and the hours of the Indian day, gathered into one album you can listen to.</p>
		</div>
		<div>
			<p class="eyebrow">Colophon</p>
			<p class="muted">The archive is by Irena Romendik and collaborators. Generative sound, tanpura, tabla and pakhawaj are synthesised live in your browser. Recorded leads and paintings come from the original archive.</p>
		</div>
		<div>
			<p class="eyebrow">Elsewhere</p>
			<p><a href="{base}/../" rel="external">The original archive (v1)</a></p>
			<p><a href="{base}/lens/">Museum Lens (AR)</a></p>
		</div>
	</div>
</footer>

<style>
	.skip { position: absolute; left: -999px; top: 0; background: var(--ink); color: var(--paper); padding: 0.5em 1em; z-index: 1000; }
	.skip:focus { left: 1rem; top: 1rem; }
	main { min-height: 70dvh; }
	.colophon { padding: 4rem 0 3rem; font-size: var(--step--1); }
	.rule { height: 7px; border-block: 1px solid var(--line); margin-bottom: 2.5rem; }
	.cols { display: grid; grid-template-columns: 1.4fr 1fr 0.8fr; gap: 2.5rem; }
	.big { font-size: var(--step-3); line-height: 1; margin-bottom: 0.4em; color: var(--accent); }
	.colophon a { text-decoration-color: var(--accent); text-underline-offset: 3px; }
	@media (max-width: 760px) { .cols { grid-template-columns: 1fr; gap: 1.5rem; } }
</style>
