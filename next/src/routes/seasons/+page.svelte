<script>
	import { base } from '$app/paths';
	import { onMount } from 'svelte';
	import { SEASONS, ragaById, seasonForDate } from '$lib/data/ragas.js';
	import { playSeason, stopAll, player, media } from '$lib/audio/player.svelte.js';
	import { theme } from '$lib/theme.svelte.js';

	let soundOn = $state(false);
	let visible = $state(SEASONS[0].id);
	let current = $state('');
	/** @type {HTMLElement[]} */
	let panels = [];

	onMount(() => {
		current = seasonForDate().id;
		const io = new IntersectionObserver(
			(entries) => {
				for (const e of entries) if (e.isIntersecting) visible = e.target.dataset.id;
			},
			{ threshold: 0.55 }
		);
		panels.forEach((p) => p && io.observe(p));
		return () => io.disconnect();
	});

	$effect(() => {
		const s = SEASONS.find((x) => x.id === visible);
		theme.raga = s.raga;
		if (soundOn) playSeason(s.audio, `${s.name} · ${s.english}`, s.raga);
	});

	function toggleSound() {
		soundOn = !soundOn;
		if (soundOn) {
			const s = SEASONS.find((x) => x.id === visible);
			playSeason(s.audio, `${s.name} · ${s.english}`, s.raga);
		} else stopAll();
	}
</script>

<svelte:head><title>The six seasons — Rāgamālā</title></svelte:head>

<div class="rail" aria-hidden="true">
	{#each SEASONS as s}
		<a href="#{s.id}" class:on={visible === s.id} class="deva">{s.deva}</a>
	{/each}
</div>

<button class="sound btn" class:solid={soundOn} onclick={toggleSound} aria-pressed={soundOn}>
	{soundOn ? '♪ Seasons are sounding' : '♪ Let the seasons sound'}
</button>

{#each SEASONS as s, i}
	{@const r = ragaById(s.raga)}
	<section class="panel" id={s.id} data-id={s.id} bind:this={panels[i]} class:visible={visible === s.id}>
		<div class="bg" style="background-image:url({media(`img/${s.image}.webp`)})"></div>
		<div class="shade"></div>
		<div class="wrap content">
			<p class="eyebrow">{i + 1} / 6 · {s.months}{current === s.id ? ' · you are here' : ''}</p>
			<h2><span class="deva">{s.deva}</span> {s.name}</h2>
			<p class="en">{s.english}</p>
			<p class="line">{s.line}</p>
			<p class="symbol">{s.symbol}</p>
			<a class="raga" href="{base}/raga/{r.id}/">
				<img src={media(`thumb/${r.painting}.webp`)} alt="" loading="lazy" />
				<span>
					<span class="small">Its raga</span>
					<span class="rn">{r.name} <span class="deva">{r.deva}</span></span>
					<span class="small">{r.epithet} →</span>
				</span>
			</a>
		</div>
	</section>
{/each}

<style>
	.panel { position: relative; min-height: 92dvh; display: flex; align-items: flex-end; overflow: hidden; isolation: isolate; scroll-margin-top: 64px; }
	.bg { position: absolute; inset: -4%; background-size: cover; background-position: center; z-index: -2; transform: scale(1.08); transition: transform 6s var(--ease), filter 1.2s; filter: saturate(0.8); }
	.panel.visible .bg { transform: scale(1); filter: saturate(1.05); }
	.shade { position: absolute; inset: 0; z-index: -1; background: linear-gradient(to top, rgb(14 10 6 / 0.88) 0%, rgb(14 10 6 / 0.45) 45%, transparent 75%); }
	.content { color: #fbf3e2; padding: 4rem 0 5rem; display: grid; gap: 0.2rem; max-width: 1240px; }
	.content .eyebrow { color: var(--haldi); }
	h2 { font-size: var(--step-5); line-height: 0.95; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 1.2rem; }
	h2 .deva { font-family: 'Tiro Devanagari Hindi'; font-size: 0.6em; color: var(--haldi); }
	.en { font-style: italic; font-size: var(--step-1); opacity: 0.85; margin: 0 0 1rem; }
	.line { font-size: var(--step-1); max-width: 30em; line-height: 1.45; }
	.symbol { font-size: 0.8rem; letter-spacing: 0.2em; text-transform: uppercase; opacity: 0.7; }
	.raga {
		display: inline-flex; align-items: center; gap: 1rem; margin-top: 1rem; text-decoration: none; color: inherit; justify-self: start;
		background: rgb(255 248 232 / 0.1); border: 1px solid rgb(255 248 232 / 0.3); border-radius: 6px; padding: 0.6rem 1.2rem 0.6rem 0.6rem;
		backdrop-filter: blur(8px); transition: background 0.3s;
	}
	.raga:hover { background: rgb(255 248 232 / 0.2); }
	.raga img { width: 52px; height: 78px; object-fit: cover; border: 2px solid var(--haldi); }
	.raga > span { display: flex; flex-direction: column; line-height: 1.25; }
	.small { font-size: 0.75rem; opacity: 0.8; letter-spacing: 0.08em; }
	.rn { font-family: var(--display); font-size: 1.6rem; }
	.rn .deva { font-family: 'Tiro Devanagari Hindi'; font-size: 0.7em; color: var(--haldi); }

	.rail { position: fixed; right: 1.2rem; top: 50%; transform: translateY(-50%); z-index: 40; display: flex; flex-direction: column; gap: 0.6rem; }
	.rail a { color: #fbf3e2; text-decoration: none; font-size: 0.95rem; opacity: 0.45; text-shadow: 0 1px 6px rgb(0 0 0 / 0.6); transition: 0.3s; text-align: right; }
	.rail a.on { opacity: 1; color: var(--haldi); transform: translateX(-4px); }
	.sound { position: fixed; left: 50%; transform: translateX(-50%); top: 84px; z-index: 40; background: rgb(20 14 8 / 0.55); color: #fbf3e2; border-color: rgb(255 248 232 / 0.5); backdrop-filter: blur(8px); }
	.sound.solid { background: var(--accent); border-color: var(--accent); }
	@media (max-width: 820px) { .sound { top: 116px; } .rail { right: 0.5rem; } }
</style>
