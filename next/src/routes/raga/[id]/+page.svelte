<script>
	import { base } from '$app/paths';
	import { onMount } from 'svelte';
	import Folio from '$lib/components/Folio.svelte';
	import SwaraKeys from '$lib/components/SwaraKeys.svelte';
	import QR from '$lib/components/QR.svelte';
	import { RAGAS, ragaById, swaraOf } from '$lib/data/ragas.js';
	import { mutateDNA } from '$lib/audio/engine.js';
	import { player, playRecording, playAlap, toggleDrone, togglePause } from '$lib/audio/player.svelte.js';
	import { theme } from '$lib/theme.svelte.js';

	let { data } = $props();
	const raga = $derived(ragaById(data.id));
	const idx = $derived(RAGAS.findIndex((r) => r.id === raga.id));
	const prev = $derived(RAGAS[(idx - 1 + RAGAS.length) % RAGAS.length]);
	const next = $derived(RAGAS[(idx + 1) % RAGAS.length]);
	const parentRaga = $derived(raga.parent ? ragaById(raga.parent) : null);

	$effect(() => { theme.raga = raga.id; });

	let alive = $state(false);
	let voice = $state(/** @type {'pluck'|'flute'} */ ('pluck'));
	let mode = $state('sitar');
	let speaking = $state(false);
	let origin = $state('');
	onMount(() => {
		origin = location.origin;
		return () => window.speechSynthesis?.cancel();
	});
	$effect(() => {
		// reset per raga
		raga.id;
		alive = false;
		mode = raga.leads.length ? 'sitar' : 'alap';
	});

	const thisPlaying = $derived(player.playing && player.current?.ragaId === raga.id);

	function listen() {
		if (thisPlaying) return togglePause();
		if (mode === 'alap') playAlap(raga.dna, { ragaId: raga.id, title: raga.name, subtitle: `improvised alap · ${voice === 'flute' ? 'bansuri' : 'plucked'}`, voice, loop: true });
		else playRecording(raga.id, mode);
		alive = true;
	}
	function chooseMode(m) {
		mode = m;
		if (thisPlaying) {
			if (m === 'alap') playAlap(raga.dna, { ragaId: raga.id, title: raga.name, voice, loop: true });
			else playRecording(raga.id, m);
		}
	}

	/** @param {any} member */
	function hear(member) {
		const dna = mutateDNA(raga.dna, member.mutation);
		playAlap(dna, {
			ragaId: raga.id,
			title: member.name,
			subtitle: `${member.type === 'ragini' ? 'ragini' : 'ragaputra'} of ${raga.name} · improvised`,
			voice: member.type === 'ragini' ? 'flute' : 'pluck'
		});
	}
	const memberScale = (m) => mutateDNA(raga.dna, m.mutation).arohana.slice(0, -1).map((n) => swaraOf(n).s).join(' ');

	function readAloud() {
		const synth = window.speechSynthesis;
		if (!synth) return;
		if (speaking) { synth.cancel(); speaking = false; return; }
		const u = new SpeechSynthesisUtterance(`${raga.name}. ${raga.epithet}. ${raga.story} ${raga.look}`);
		u.rate = 0.9;
		const v = synth.getVoices().find((v) => /en-IN/i.test(v.lang)) || synth.getVoices().find((v) => /^en/i.test(v.lang));
		if (v) u.voice = v;
		u.onend = u.onerror = () => (speaking = false);
		speaking = true;
		synth.speak(u);
	}

	const lensHref = $derived(`${base}/lens/?focus=${raga.id}`);
</script>

<svelte:head>
	<title>{raga.name} · {raga.epithet} — Rāgamālā</title>
	<meta name="description" content="{raga.name}: {raga.description}" />
</svelte:head>

<article>
	<div class="band header" aria-label="Folio inscription">
		<span class="deva">॥ श्री {raga.deva} राग ॥</span>
		<span class="sep">✦</span>
		<span>{raga.season.name} · {raga.hourLabel}</span>
		<span class="sep">✦</span>
		<span class="deva">{raga.season.deva} ऋतु</span>
	</div>

	<section class="wrap top">
		<div class="art">
			<Folio {raga} {alive} eager />
			<div class="art-ctrls">
				<button class="btn" aria-pressed={alive} onclick={() => (alive = !alive)}>
					<span class="pip" class:on={alive}></span>{alive ? 'Animated' : 'Bring it to life'}
				</button>
				<a class="btn" href={lensHref}>View in AR</a>
			</div>
		</div>

		<div class="copy">
			<p class="eyebrow">{raga.parent ? `Ragini · wife of ${parentRaga.name}` : 'Raga · one of the six'}</p>
			<h1>{raga.name}</h1>
			<p class="deva-name deva">{raga.deva}</p>
			<p class="epithet">{raga.epithet}</p>

			<div class="chips">
				<span><b>Season</b> {raga.season.name}, {raga.season.english.toLowerCase()}</span>
				<span><b>Hour</b> {raga.hourLabel}</span>
				<span><b>Rasa</b> {raga.rasa}</span>
			</div>

			<p class="story">{raga.story}</p>
			<p class="look"><span class="eyebrow">How to look</span> {raga.look}</p>

			<div class="listen ruled">
				<div class="seg" role="radiogroup" aria-label="What to hear">
					{#if raga.leads.includes('sitar')}<button role="radio" aria-checked={mode === 'sitar'} onclick={() => chooseMode('sitar')}>Sitar recording</button>{/if}
					{#if raga.leads.includes('flute')}<button role="radio" aria-checked={mode === 'flute'} onclick={() => chooseMode('flute')}>Bansuri recording</button>{/if}
					<button role="radio" aria-checked={mode === 'alap'} onclick={() => chooseMode('alap')}>Improvise live</button>
				</div>
				<div class="listen-row">
					<button class="btn solid big" onclick={listen}>
						{#if thisPlaying}
							<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg> Pause
						{:else}
							<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a.6.6 0 0 0 .9.5l10.2-6.5a.6.6 0 0 0 0-1L8.9 5a.6.6 0 0 0-.9.5z" /></svg> Listen
						{/if}
					</button>
					<button class="btn" aria-pressed={player.drone} onclick={() => toggleDrone()}>Tanpura drone</button>
					<button class="btn" aria-pressed={speaking} onclick={readAloud}>{speaking ? 'Stop reading' : 'Read aloud'}</button>
				</div>
				{#if mode === 'alap'}
					<p class="note muted">This alap is composed as it plays, from the raga's notes, its vadi and its manner of movement, so you won't hear the same phrase twice.</p>
				{/if}
			</div>
		</div>
	</section>

	<section class="wrap block">
		<header class="sec-head">
			<p class="eyebrow">The notes · swara</p>
			<h2>Play {raga.name} yourself</h2>
			<p class="muted">
				A raga is a path, not just a set of notes. {raga.name} climbs by <strong>{raga.dna.arohana.map((n) => swaraOf(n).s).join(' ')}</strong>
				and descends by <strong>{raga.dna.avarohana.map((n) => swaraOf(n).s).join(' ')}</strong>.
				The <em>vadi</em> ({swaraOf(raga.dna.vadi).s}) is the king note, and the <em>samvadi</em> ({swaraOf(raga.dna.samvadi).s}) is its minister.
				It moves in a <em>{raga.dna.playStyle.replace('-', ' ')}</em> manner, at a <em>{raga.dna.tempo.replace('-', '–')}</em> pace.
			</p>
		</header>
		<SwaraKeys dna={raga.dna} bind:voice />
	</section>

	{#if raga.family.length}
		<section class="wrap block">
			<header class="sec-head">
				<p class="eyebrow">The family · parivar</p>
				<h2>{raga.parent ? `${raga.name}'s sons` : `The household of ${raga.name}`}</h2>
				<p class="muted">Each relative takes the parent's scale and changes it: a flattened note, a dropped note, a quicker pulse. Press play and the engine works out that change and improvises in it.</p>
			</header>
			<ol class="family">
				{#each raga.family as m, i}
					<li class="member" style="--i:{i}">
						<div class="m-head">
							<span class="m-num">{i + 1}</span>
							<div>
								<h3>{m.name}</h3>
								<span class="m-type">{m.type === 'ragini' ? 'Ragini' : 'Ragaputra'}</span>
							</div>
							<button class="play-mini" onclick={() => hear(m)} aria-label="Hear {m.name}">
								{#if player.playing && player.current?.title === m.name}
									<svg viewBox="0 0 24 24"><rect x="6.5" y="6.5" width="11" height="11" rx="1.5" /></svg>
								{:else}
									<svg viewBox="0 0 24 24"><path d="M8 5.5v13a.6.6 0 0 0 .9.5l10.2-6.5a.6.6 0 0 0 0-1L8.9 5a.6.6 0 0 0-.9.5z" /></svg>
								{/if}
							</button>
						</div>
						{#if m.description}<p class="m-desc">{m.description}</p>{/if}
						{#if m.mutation?.description}<p class="m-mut"><span>♪</span> {m.mutation.description}</p>{/if}
						<p class="m-scale">{memberScale(m)}</p>
						{#if m.children.length}
							<div class="sons">
								<span class="eyebrow">Sons</span>
								{#each m.children as s}
									<button class="son" onclick={() => hear(s)} title={s.mutation?.description || ''}>{s.name}</button>
								{/each}
							</div>
						{/if}
					</li>
				{/each}
			</ol>
		</section>
	{/if}

	<section class="wrap block lensbox">
		<div class="ruled lens-inner">
			<div>
				<p class="eyebrow">Museum lens</p>
				<h2>See {raga.name} move</h2>
				<p>Open the lens on your phone and point it at this painting on your screen. The scene starts moving and {raga.name} begins to play.</p>
				<a class="btn solid" href={lensHref}>Open the lens</a>
			</div>
			{#if origin}<QR text={`${origin}${lensHref}`} />{/if}
		</div>
	</section>

	<nav class="wrap pager" aria-label="More folios">
		<a href="{base}/raga/{prev.id}/" class="pg">
			<span class="muted">← Previous folio</span>
			<span class="pg-name">{prev.name} <span class="deva">{prev.deva}</span></span>
		</a>
		<a href="{base}/raga/{next.id}/" class="pg right">
			<span class="muted">Next folio →</span>
			<span class="pg-name">{next.name} <span class="deva">{next.deva}</span></span>
		</a>
	</nav>
</article>

<style>
	.header { display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap; text-align: center; font-size: 0.95rem; }
	.sep { color: var(--vermilion); }
	.top { display: grid; grid-template-columns: minmax(280px, 0.9fr) 1.1fr; gap: clamp(2rem, 5vw, 5rem); padding: clamp(2rem, 4vw, 3.5rem) 0; align-items: start; }
	.art { position: sticky; top: 90px; }
	.art-ctrls { display: flex; gap: 0.6rem; justify-content: center; margin-top: 1.2rem; flex-wrap: wrap; }
	.pip { width: 8px; height: 8px; border-radius: 50%; background: var(--muted); }
	.pip.on { background: var(--vermilion); }
	h1 { font-size: var(--step-5); line-height: 0.88; margin-top: 0.4rem; }
	.deva-name { font-size: var(--step-3); color: var(--accent); margin: 0.2rem 0 0; line-height: 1.2; }
	.epithet { font-style: italic; font-size: var(--step-1); color: var(--muted); }
	.chips { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 1.2rem 0 1.6rem; }
	.chips span { border: 1px solid var(--line); border-radius: 999px; padding: 0.3rem 0.8rem; font-size: 0.82rem; }
	.chips b { font-weight: 400; color: var(--accent); letter-spacing: 0.1em; text-transform: uppercase; font-size: 0.7rem; margin-right: 0.3rem; }
	.story { font-size: var(--step-1); line-height: 1.55; }
	.story::first-letter { font-family: var(--display); float: left; font-size: 3.6em; line-height: 0.8; padding: 0.08em 0.1em 0 0; color: var(--accent); }
	.look { border-left: 3px solid var(--haldi); padding-left: 1rem; }
	.look .eyebrow { display: block; margin-bottom: 0.2rem; }
	.listen { padding: 1.2rem; margin-top: 2rem; display: grid; gap: 1rem; background: color-mix(in oklab, var(--paper) 60%, transparent); }
	.listen-row { display: flex; flex-wrap: wrap; gap: 0.6rem; }
	.btn.big { font-size: 1rem; padding: 0.7em 1.4em; }
	.note { font-size: 0.85rem; margin: 0; }
	.seg { display: inline-flex; flex-wrap: wrap; border: 1px solid var(--line); border-radius: 999px; padding: 3px; justify-self: start; }
	.seg button { border: 0; background: transparent; border-radius: 999px; padding: 0.4em 0.9em; cursor: pointer; font-size: var(--step--1); color: var(--muted); }
	.seg button[aria-checked='true'] { background: var(--ink); color: var(--paper); }

	.block { padding: clamp(2.5rem, 5vw, 4.5rem) 0; border-top: 1px solid var(--line); }
	.sec-head { max-width: 46rem; margin-bottom: 2rem; }
	.sec-head h2 { font-size: var(--step-3); margin: 0.3rem 0 0.8rem; }

	.family { list-style: none; padding: 0; margin: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1rem; }
	.member {
		padding: 1.2rem; border: 1px solid var(--line); border-radius: var(--radius);
		background: color-mix(in oklab, var(--paper) 55%, transparent); display: flex; flex-direction: column; gap: 0.6rem;
		animation: rise 0.7s var(--ease) both; animation-delay: calc(var(--i) * 60ms);
	}
	@keyframes rise { from { opacity: 0; transform: translateY(14px); } }
	.m-head { display: flex; align-items: center; gap: 0.8rem; }
	.m-head > div { flex: 1; }
	.m-num { width: 2rem; height: 2rem; flex: none; display: grid; place-items: center; border-radius: 50%; border: 1.5px solid var(--vermilion); color: var(--vermilion); font-size: 0.9rem; }
	h3 { font-size: 1.45rem; }
	.m-type { font-size: 0.7rem; letter-spacing: 0.16em; text-transform: uppercase; color: var(--muted); }
	.play-mini { width: 40px; height: 40px; border-radius: 50%; border: 0; background: var(--accent); color: #fff8ec; display: grid; place-items: center; cursor: pointer; flex: none; transition: transform 0.2s; }
	.play-mini:hover { transform: scale(1.08); }
	.play-mini svg { width: 18px; fill: currentColor; }
	.m-desc { margin: 0; font-size: 0.95rem; }
	.m-mut { margin: 0; font-size: 0.85rem; color: var(--muted); font-style: italic; }
	.m-mut span { color: var(--accent); font-style: normal; }
	.m-scale { margin: 0; font-size: 0.78rem; letter-spacing: 0.06em; color: var(--accent); }
	.sons { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; border-top: 1px dashed var(--line); padding-top: 0.6rem; margin-top: auto; }
	.sons .eyebrow { font-size: 0.66rem; margin-right: 0.2rem; }
	.son { border: 1px solid var(--line); background: transparent; border-radius: 999px; padding: 0.15rem 0.65rem; font-size: 0.82rem; cursor: pointer; }
	.son:hover { background: var(--haldi); color: #2a1a0b; border-color: var(--haldi); }

	.lens-inner { display: grid; grid-template-columns: 1fr auto; gap: 2rem; align-items: center; padding: clamp(1.4rem, 3vw, 2.4rem); }
	.lens-inner h2 { font-size: var(--step-2); margin: 0.3rem 0 0.8rem; }

	.pager { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; padding: 2rem 0 1rem; }
	.pg { display: flex; flex-direction: column; text-decoration: none; padding: 1.2rem; border: 1px solid var(--line); border-radius: var(--radius); transition: background 0.2s; }
	.pg:hover { background: color-mix(in oklab, var(--paper) 70%, transparent); }
	.pg.right { text-align: right; }
	.pg-name { font-family: var(--display); font-size: var(--step-2); }
	.pg-name .deva { font-family: 'Tiro Devanagari Hindi'; color: var(--accent); font-size: 0.7em; }

	@media (max-width: 900px) {
		.top { grid-template-columns: 1fr; }
		.art { position: relative; top: 0; max-width: 380px; margin-inline: auto; width: 100%; }
		.lens-inner { grid-template-columns: 1fr; }
		.lens-inner :global(.qr) { display: none; }
	}
</style>
