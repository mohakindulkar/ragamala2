<script>
	import { PARENTS, RAGAS, ragaById, SWARA, seasonForDate } from '$lib/data/ragas.js';
	import { TALS, tuneDrone } from '$lib/audio/engine.js';
	import { player, playRecording, playAlap, stopAll, toggleDrone, setPercussion, setBpm, media } from '$lib/audio/player.svelte.js';
	import { theme } from '$lib/theme.svelte.js';
	import { onMount } from 'svelte';

	let ragaId = $state('malkauns');
	let liveLead = $state(false);
	onMount(() => {
		ragaId = player.current?.ragaId || seasonForDate().raga;
	});
	const raga = $derived(ragaById(ragaId));
	$effect(() => { theme.raga = ragaId; });

	const leadOn = $derived(player.playing && player.current?.ragaId === ragaId && (player.current.kind === 'recording' || player.current.kind === 'alap'));
	const sitarOn = $derived(leadOn && (player.current.kind === 'alap' ? player.current.subtitle.includes('plucked') : player.lead === 'sitar'));
	const fluteOn = $derived(leadOn && (player.current.kind === 'alap' ? player.current.subtitle.includes('bansuri') : player.lead === 'flute'));

	/** @param {'sitar'|'flute'} which */
	function lead(which) {
		const on = which === 'sitar' ? sitarOn : fluteOn;
		if (on) return stopAll();
		if (liveLead || !raga.leads.includes(which)) {
			playAlap(raga.dna, {
				ragaId, title: raga.name, loop: true,
				subtitle: `improvised · ${which === 'flute' ? 'bansuri' : 'plucked'}`,
				voice: which === 'flute' ? 'flute' : 'pluck'
			});
		} else playRecording(ragaId, which);
	}
	function pickRaga(id) {
		const wasLead = leadOn ? (sitarOn ? 'sitar' : 'flute') : null;
		ragaId = id;
		tuneDrone(ragaById(id).dna);
		if (player.drone) { toggleDrone(false); setTimeout(() => toggleDrone(true), 300); }
		if (wasLead) setTimeout(() => lead(wasLead), 50);
	}

	const tal = $derived(player.percussion ? TALS[player.percussion] : TALS.tabla);
	// vibhag markers: teentaal X 2 0 3 every 4; chautaal X 0 2 0 3 4 every 2
	const marks = $derived(
		tal.beats === 16
			? { 0: 'X', 4: '2', 8: '0', 12: '3' }
			: { 0: 'X', 2: '0', 4: '2', 6: '0', 8: '3', 10: '4' }
	);
	const swara = $derived(player.lastPc ? SWARA[player.lastPc] : null);
</script>

<svelte:head><title>The baithak — Rāgamālā</title></svelte:head>

<section class="wrap head">
	<p class="eyebrow">The music room · <span class="deva">बैठक</span></p>
	<h1>Sit, and play together</h1>
	<p class="muted">
		Wake the instruments one at a time. The tanpura tunes itself to the raga, the sitar and bansuri play recordings or improvise live, and the tabla and pakhawaj keep the tal. Everything except the recordings is synthesised as you listen.
	</p>
</section>

<section class="wrap ragas" aria-label="Choose a raga">
	{#each RAGAS as r}
		<button class="rchip" aria-pressed={ragaId === r.id} onclick={() => pickRaga(r.id)}>
			<img src={media(`thumb/${r.painting}.webp`)} alt="" />
			<span>{r.name}</span>
		</button>
	{/each}
</section>

<section class="wrap">
	<div class="stage" style="background-image:url({media('img/baithak-bg.webp')})">
		<div class="swara-big" aria-live="off">
			{#if swara && (leadOn)}
				{#key player.noteSeq}
					<span class="deva pop">{swara.d}</span>
				{/key}
			{/if}
		</div>
		<button class="inst tanpura" class:on={player.drone} onclick={() => toggleDrone()} aria-pressed={player.drone} aria-label="Tanpura">
			<img src={media('img/instrument-tanpura.webp')} alt="" />
		</button>
		<button class="inst sitar" class:on={sitarOn} onclick={() => lead('sitar')} aria-pressed={sitarOn} aria-label="Sitar">
			<img src={media('img/instrument-sitar.webp')} alt="" />
		</button>
		<button class="inst pakhawaj" class:on={player.percussion === 'pakhawaj'} onclick={() => setPercussion(player.percussion === 'pakhawaj' ? null : 'pakhawaj')} aria-pressed={player.percussion === 'pakhawaj'} aria-label="Pakhawaj">
			<img src={media('img/instrument-pakhawaj.webp')} alt="" />
		</button>
		<button class="inst tabla" class:on={player.percussion === 'tabla'} onclick={() => setPercussion(player.percussion === 'tabla' ? null : 'tabla')} aria-pressed={player.percussion === 'tabla'} aria-label="Tabla">
			<img src={media('img/instrument-tabla.webp')} alt="" />
		</button>
		<button class="inst flute" class:on={fluteOn} onclick={() => lead('flute')} aria-pressed={fluteOn} aria-label="Bansuri flute">
			<img src={media('img/instrument-flute.webp')} alt="" />
		</button>
		<div class="tags">
			<span class:on={player.drone}>Tanpura</span>
			<span class:on={player.percussion === 'pakhawaj'}>Pakhawaj</span>
			<span class:on={fluteOn}>Bansuri</span>
			<span class:on={player.percussion === 'tabla'}>Tabla</span>
			<span class:on={sitarOn}>Sitar</span>
		</div>
	</div>

	<div class="console ruled">
		<div class="cell">
			<p class="eyebrow">Lead</p>
			<div class="seg" role="radiogroup" aria-label="Lead source">
				<button role="radio" aria-checked={!liveLead} disabled={!raga.leads.length} onclick={() => (liveLead = false)}>Recording</button>
				<button role="radio" aria-checked={liveLead || !raga.leads.length} onclick={() => (liveLead = true)}>Improvise live</button>
			</div>
			<p class="muted small">{raga.name}: {raga.dna.arohana.length - 1} notes, {raga.dna.playStyle.replace('-', ' ')}</p>
		</div>
		<div class="cell grow">
			<p class="eyebrow">{tal.name} · {tal.beats} beats {player.percussion ? `· ${player.percussion}` : ''}</p>
			<div class="beats" style="--n:{tal.beats}">
				{#each Array(tal.beats) as _, i}
					<div class="beat" class:now={player.beat === i} class:sam={i === 0} class:khali={marks[i] === '0'}>
						<span class="mk">{marks[i] ?? ''}</span>
						<span class="dot"></span>
						<span class="bol">{tal.bols[i]}</span>
					</div>
				{/each}
			</div>
		</div>
		<div class="cell">
			<label class="eyebrow" for="bpm">Laya · {player.bpm} bpm</label>
			<input id="bpm" type="range" min="40" max="160" step="2" value={player.bpm} oninput={(e) => setBpm(+e.currentTarget.value)} />
			<p class="muted small">{player.bpm < 70 ? 'vilambit (slow)' : player.bpm < 110 ? 'madhya (medium)' : 'drut (fast)'}</p>
		</div>
	</div>
</section>

<style>
	.head { padding: clamp(2rem, 5vw, 4rem) 0 1.5rem; max-width: 52rem; }
	h1 { font-size: var(--step-4); margin: 0.3rem 0 1rem; }
	.ragas { display: flex; gap: 0.5rem; overflow-x: auto; padding-bottom: 1rem; scrollbar-width: none; }
	.rchip { display: flex; align-items: center; gap: 0.5rem; padding: 0.25rem 0.9rem 0.25rem 0.25rem; border: 1px solid var(--line); border-radius: 999px; background: transparent; cursor: pointer; white-space: nowrap; transition: 0.2s; }
	.rchip img { width: 30px; height: 30px; border-radius: 50%; object-fit: cover; }
	.rchip span { font-family: var(--display); font-size: 1.05rem; padding-top: 0.15em; }
	.rchip[aria-pressed='true'] { background: var(--ink); color: var(--paper); border-color: var(--ink); }

	.stage { position: relative; width: 100%; aspect-ratio: 1920 / 1034; background-size: cover; background-position: center; border-radius: 4px; overflow: hidden; box-shadow: 0 30px 60px -30px rgb(30 20 0 / 0.5); }
	.inst { position: absolute; padding: 0; border: 0; background: none; cursor: pointer; filter: saturate(0.55) sepia(0.15); opacity: 0.82; transition: opacity 0.4s, filter 0.4s, transform 0.4s var(--ease); transform-origin: 50% 90%; }
	.inst img { width: 100%; height: 100%; object-fit: contain; pointer-events: none; }
	.inst:hover { opacity: 0.95; filter: saturate(0.9); }
	.inst.on { opacity: 1; filter: saturate(1.1) drop-shadow(0 0 18px rgb(255 214 120 / 0.85)); }
	.inst.on img { animation: sway 3.2s ease-in-out infinite; }
	.inst:focus-visible { outline: 3px solid var(--accent); }
	@keyframes sway { 50% { transform: rotate(1.6deg) translateY(-1%); } }
	.tanpura { height: 71.5%; width: 26%; left: 5%; bottom: 18.5%; z-index: 2; rotate: -15deg; }
	.sitar { height: 64.9%; width: 24%; right: 9%; bottom: 17%; z-index: 3; rotate: 10deg; }
	.pakhawaj { width: 23%; height: 25%; left: 29%; bottom: 14%; z-index: 4; }
	.tabla { width: 19.5%; height: 22%; left: 49.8%; bottom: 18.5%; z-index: 5; }
	.flute { width: 21%; height: 9%; left: 34%; bottom: 11.9%; z-index: 6; rotate: 3deg; }
	.flute img { transform: scaleX(-1); }
	.tags { position: absolute; left: 0; right: 0; bottom: 2.5%; display: flex; justify-content: space-around; z-index: 7; pointer-events: none; }
	.tags span { font-size: clamp(0.6rem, 1vw, 0.85rem); letter-spacing: 0.15em; text-transform: uppercase; color: #3a2a12; opacity: 0.45; transition: 0.3s; }
	.tags span.on { opacity: 1; color: var(--vermilion); }
	.swara-big { position: absolute; top: 14%; left: 50%; transform: translateX(-50%); z-index: 1; height: 30%; display: grid; place-items: center; pointer-events: none; }
	.pop { font-size: clamp(3rem, 9vw, 8rem); color: #fff6d8; text-shadow: 0 0 30px rgb(255 190 60 / 0.9), 0 2px 0 rgb(120 60 0 / 0.5); animation: pop 0.9s var(--ease) forwards; }
	@keyframes pop { from { opacity: 0; transform: scale(0.6); } 20% { opacity: 1; transform: scale(1); } to { opacity: 0; transform: scale(1.15) translateY(-10%); } }

	.console { display: grid; grid-template-columns: 220px 1fr 220px; gap: 1.5rem; padding: 1.4rem; margin: 1.5rem 0 3rem; background: color-mix(in oklab, var(--paper) 70%, transparent); align-items: start; }
	.cell .eyebrow { display: block; margin: 0 0 0.6rem; }
	.small { font-size: 0.8rem; margin: 0.6rem 0 0; }
	.seg { display: inline-flex; flex-wrap: wrap; border: 1px solid var(--line); border-radius: 999px; padding: 3px; }
	.seg button { border: 0; background: transparent; border-radius: 999px; padding: 0.35em 0.8em; cursor: pointer; font-size: 0.82rem; color: var(--muted); }
	.seg button[aria-checked='true'] { background: var(--ink); color: var(--paper); }
	.seg button:disabled { opacity: 0.35; cursor: not-allowed; }
	.beats { display: grid; grid-template-columns: repeat(var(--n), 1fr); gap: 2px; }
	.beat { display: flex; flex-direction: column; align-items: center; gap: 0.25rem; }
	.mk { font-size: 0.75rem; color: var(--accent); height: 1rem; }
	.dot { width: 100%; max-width: 26px; aspect-ratio: 1; border-radius: 50%; border: 1.5px solid var(--line); transition: background 0.08s, transform 0.08s; }
	.beat.sam .dot { border-color: var(--vermilion); }
	.beat.khali .dot { border-style: dashed; }
	.beat.now .dot { background: var(--accent); border-color: var(--accent); transform: scale(1.15); }
	.bol { font-size: 0.62rem; color: var(--muted); }
	input[type='range'] { width: 100%; accent-color: var(--accent); }
	@media (max-width: 860px) {
		.console { grid-template-columns: 1fr; }
		.bol { display: none; }
	}
</style>
