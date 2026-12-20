<script>
	import { base } from '$app/paths';
	import { onMount } from 'svelte';
	import Folio from '$lib/components/Folio.svelte';
	import PraharWheel from '$lib/components/PraharWheel.svelte';
	import QR from '$lib/components/QR.svelte';
	import { RAGAS, PARENTS, ragaById, seasonForDate, praharFor } from '$lib/data/ragas.js';
	import { player, playRecording, toggleDrone, media } from '$lib/audio/player.svelte.js';
	import { theme } from '$lib/theme.svelte.js';

	// Prerendered with a stable default, then switched to the visitor's real moment.
	let nowD = $state(new Date('2026-12-20T20:00:00'));
	let mounted = $state(false);
	onMount(() => {
		nowD = new Date();
		mounted = true;
		theme.raga = null;
	});

	const season = $derived(seasonForDate(nowD));
	const raga = $derived(ragaById(season.raga));
	const prahar = $derived(praharFor(nowD.getHours()));
	const greeting = $derived.by(() => {
		const h = nowD.getHours();
		return h < 4 ? 'Tonight' : h < 12 ? 'This morning' : h < 17 ? 'This afternoon' : 'This evening';
	});
	const isPlayingThis = $derived(player.playing && player.current?.ragaId === raga.id);

	function listen() {
		playRecording(raga.id);
		if (!player.drone) toggleDrone(true);
	}

	let alive = $state(true);
</script>

<svelte:head>
	<title>Rāgamālā — {raga.name} holds the season</title>
</svelte:head>

<!-- ============ HERO: the raga of this moment ============ -->
<section class="hero">
	<div class="watermark deva" aria-hidden="true">{raga.deva}</div>
	<div class="wrap grid">
		<div class="copy">
			<p class="eyebrow">
				{season.name} · {season.english.toLowerCase()} · <span class="deva">{prahar.deva}</span> {prahar.en.toLowerCase()}
			</p>
			<h1>
				<span class="lead">{greeting}, the season belongs to</span>
				<span class="name">{raga.name}</span>
			</h1>
			<p class="epithet"><span class="deva">{raga.deva}</span> — {raga.epithet}</p>
			<p class="story">{raga.story.split('. ').slice(0, 2).join('. ')}.</p>
			<div class="actions">
				<button class="btn solid" onclick={listen} aria-pressed={isPlayingThis}>
					<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a.6.6 0 0 0 .9.5l10.2-6.5a.6.6 0 0 0 0-1L8.9 5a.6.6 0 0 0-.9.5z" /></svg>
					{isPlayingThis ? 'Listening…' : `Listen to ${raga.name}`}
				</button>
				<a class="btn" href="{base}/raga/{raga.id}/">Open the folio →</a>
			</div>
			<dl class="facts">
				<div><dt>Hour</dt><dd>{raga.hourLabel}</dd></div>
				<div><dt>Rasa</dt><dd>{raga.rasa}</dd></div>
				<div><dt>Season</dt><dd>{season.symbol}</dd></div>
			</dl>
		</div>
		<div class="art">
			<Folio {raga} arch {alive} eager />
			<button class="alive" onclick={() => (alive = !alive)} aria-pressed={alive}>
				<span class="dot"></span>{alive ? 'The painting breathes' : 'Still painting'}
			</button>
		</div>
	</div>
</section>

<!-- ============ the clock ============ -->
<section class="clock">
	<div class="band-strip band" aria-hidden="true">
		<span>॥ समय ॥</span> <span>Every raga has its hour</span> <span>॥ ऋतु ॥</span> <span>Every raga has its season</span> <span>॥ रस ॥</span> <span>Every raga has its mood</span>
	</div>
	<div class="wrap clock-grid">
		<div class="clock-copy">
			<p class="eyebrow">The clock of ragas</p>
			<h2>Music that keeps time with the sky</h2>
			<p>
				In Hindustani tradition a raga is more than a scale. It belongs to an hour of the day and often to a season. Bhairav is sung only at dawn and Malkauns only at midnight, and Megh can be sung whenever rain clouds gather.
			</p>
			<p class="muted">
				The inner ring is the sky across the twenty-four hours, divided into eight <em>prahars</em>. The outer ring is the year's six <em>ritus</em>. A thread ties each raga's season to its hour. The sun or moon shows the time where you are now.
			</p>
			<a class="btn" href="{base}/seasons/">Walk through the seasons →</a>
		</div>
		<PraharWheel />
	</div>
</section>

<!-- ============ the album strip ============ -->
<section class="album">
	<div class="wrap head">
		<div>
			<p class="eyebrow">The album</p>
			<h2>Six ragas, their wives, their sons</h2>
		</div>
		<p class="muted intro">
			Ragamala ("garland of ragas") painters imagined the ragas as a royal family. Six male ragas each have five wives, the <em>raginis</em>, and the raginis have sons, the <em>ragaputras</em>. Choose a folio to see it, hear it, and play its notes yourself.
		</p>
	</div>
	<div class="strip" role="list">
		{#each RAGAS as r, i}
			<a class="card" href="{base}/raga/{r.id}/" role="listitem" style="--i:{i}">
				<Folio raga={r} thumb transition={false} />
				<span class="num">{['१', '२', '३', '४', '५', '६', '७'][i]}</span>
				<span class="cname">{r.name}</span>
				<span class="cmeta">{r.parent ? 'Ragini of Dipak' : r.season.name} · {r.hourLabel.split('·')[0]}</span>
			</a>
		{/each}
	</div>
	<div class="wrap" style="margin-top:2rem"><a class="btn" href="{base}/garland/">See the whole family garland →</a></div>
</section>

<!-- ============ the lens ============ -->
<section class="lens wrap">
	<div class="lens-card ruled">
		<div>
			<p class="eyebrow">Museum Lens · augmented reality</p>
			<h2>Point your phone at any painting</h2>
			<p>
				Open the lens on your phone and point the camera at a painting, on this screen, in print or on a gallery wall. It recognises all seven folios, makes the scene move, and plays the raga.
			</p>
			<a class="btn solid" href="{base}/lens/">Open the lens</a>
		</div>
		{#if mounted}
			<div class="qr"><QR text={`${location.origin}${base}/lens/`} /><span class="muted">scan with your phone</span></div>
		{/if}
	</div>
</section>

<style>
	/* ---------- hero ---------- */
	.hero { position: relative; overflow: hidden; padding: clamp(2rem, 5vw, 4.5rem) 0 clamp(3rem, 6vw, 6rem); }
	.watermark {
		position: absolute; right: -2vw; top: -4vw; font-size: clamp(10rem, 30vw, 30rem); line-height: 1;
		color: var(--accent); opacity: 0.07; pointer-events: none; white-space: nowrap;
	}
	.grid { position: relative; display: grid; grid-template-columns: 1.15fr 0.85fr; gap: clamp(2rem, 5vw, 5rem); align-items: center; }
	h1 { display: flex; flex-direction: column; gap: 0.1em; margin: 0.6rem 0 0.8rem; }
	h1 .lead { font-family: var(--body); font-style: italic; font-size: var(--step-1); color: var(--muted); }
	h1 .name { font-size: var(--step-5); line-height: 0.9; color: var(--ink); letter-spacing: -0.01em; }
	.epithet { font-size: var(--step-1); color: var(--accent); margin-bottom: 1.2rem; }
	.story { max-width: 36em; font-size: var(--step-0); }
	.actions { display: flex; flex-wrap: wrap; gap: 0.75rem; margin: 1.8rem 0 2.2rem; }
	.facts { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; margin: 0; border-top: 1px solid var(--line); padding-top: 1.2rem; }
	.facts dt { font-size: 0.7rem; letter-spacing: 0.2em; text-transform: uppercase; color: var(--accent); }
	.facts dd { margin: 0.2rem 0 0; font-size: 0.92rem; line-height: 1.35; }
	.art { position: relative; max-width: 460px; justify-self: center; width: 100%; animation: rise 1.1s var(--ease) both; }
	.alive {
		position: absolute; left: 50%; bottom: -1.1rem; transform: translateX(-50%);
		display: flex; align-items: center; gap: 0.5rem; border: 1px solid var(--line); background: var(--paper);
		border-radius: 999px; padding: 0.4rem 0.95rem; font-size: 0.78rem; letter-spacing: 0.06em; cursor: pointer; white-space: nowrap;
		box-shadow: 0 6px 20px -10px rgb(0 0 0 / 0.4);
	}
	.alive .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--muted); }
	.alive[aria-pressed='true'] .dot { background: var(--vermilion); animation: pulse 1.6s infinite; }
	@keyframes pulse { 50% { box-shadow: 0 0 0 6px color-mix(in oklab, var(--vermilion) 25%, transparent); } }
	@keyframes rise { from { opacity: 0; transform: translateY(30px) scale(0.98); } }

	/* ---------- clock ---------- */
	.clock { padding-bottom: clamp(3rem, 7vw, 7rem); }
	.band-strip { display: flex; gap: 2.5rem; justify-content: center; flex-wrap: nowrap; overflow: hidden; white-space: nowrap; font-size: 0.95rem; margin-bottom: clamp(2.5rem, 6vw, 5rem); }
	.clock-grid { display: grid; grid-template-columns: 0.8fr 1.2fr; gap: clamp(2rem, 5vw, 5rem); align-items: center; }
	.clock-copy h2, .album h2, .lens h2 { font-size: var(--step-3); margin: 0.4rem 0 1rem; }
	.clock-copy p { max-width: 32em; }
	.clock-copy .btn { margin-top: 0.6rem; }

	/* ---------- album ---------- */
	.album { padding-bottom: clamp(3rem, 7vw, 7rem); }
	.head { display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; align-items: end; margin-bottom: 2rem; }
	.intro { margin: 0; }
	.strip {
		display: grid; grid-auto-flow: column; grid-auto-columns: clamp(170px, 19vw, 230px); gap: clamp(1rem, 2vw, 1.8rem);
		overflow-x: auto; padding: 1rem max(1.25rem, (100vw - 1240px) / 2) 1.5rem; scroll-padding-inline: max(1.25rem, (100vw - 1240px) / 2); scroll-snap-type: x mandatory; scrollbar-width: thin;
	}
	.card { position: relative; text-decoration: none; scroll-snap-align: start; display: flex; flex-direction: column; gap: 0.25rem; }
	.card :global(.folio) { transition: transform 0.5s var(--ease); }
	.card:hover :global(.folio) { transform: translateY(-8px) rotate(-1deg); }
	.num { position: absolute; top: -0.4rem; right: -0.4rem; width: 2rem; height: 2rem; border-radius: 50%; display: grid; place-items: center; background: var(--haldi); border: 2px solid var(--vermilion); font-size: 0.95rem; z-index: 2; color: #2a1a0b; font-family: 'Tiro Devanagari Hindi', serif; line-height: 1; }
	.cname { font-family: var(--display); font-size: 1.4rem; margin-top: 0.7rem; }
	.cmeta { font-size: 0.8rem; color: var(--muted); }

	/* ---------- lens ---------- */
	.lens { padding-bottom: 3rem; }
	.lens-card { display: grid; grid-template-columns: 1fr auto; gap: 2rem; align-items: center; padding: clamp(1.5rem, 4vw, 3rem); background: color-mix(in oklab, var(--paper) 70%, transparent); }
	.lens-card p { max-width: 38em; }
	.qr { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; font-size: 0.75rem; }

	@media (max-width: 900px) {
		.grid, .clock-grid, .head { grid-template-columns: 1fr; }
		.art { max-width: 360px; order: -1; }
		.facts { grid-template-columns: 1fr; }
		.lens-card { grid-template-columns: 1fr; }
		.qr { display: none; }
	}
</style>
