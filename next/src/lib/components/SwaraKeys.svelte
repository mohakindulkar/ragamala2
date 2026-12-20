<script>
	import { swaraOf, parseNote } from '$lib/data/ragas.js';
	import { playSwara, playScale, ensureAudio } from '$lib/audio/engine.js';
	import { player } from '$lib/audio/player.svelte.js';

	/** @type {{ dna: any, voice?: 'pluck'|'flute' }} */
	let { dna, voice = $bindable('pluck') } = $props();

	const CHROMA = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
	const present = $derived(new Set(dna.arohana.map((n) => parseNote(n)?.pc)));
	const vadiPc = $derived(parseNote(dna.vadi || '')?.pc);
	const samPc = $derived(parseNote(dna.samvadi || '')?.pc);
	let pressed = $state(/** @type {string|null} */ (null));

	/** @param {string} pc @param {number} oct */
	function hit(pc, oct = 4) {
		ensureAudio();
		const midi = parseNote(`${pc}${oct}`).midi;
		playSwara(midi, voice);
		pressed = pc + oct;
		setTimeout(() => (pressed = null), 220);
	}

	// contour of arohana → avarohana as an SVG path
	const seq = $derived([...dna.arohana, ...dna.avarohana.slice(1)].map((n) => parseNote(n)?.midi ?? 60));
	const W = 560, H = 120;
	const path = $derived.by(() => {
		const min = Math.min(...seq), max = Math.max(...seq);
		return seq
			.map((m, i) => {
				const x = 12 + (i / (seq.length - 1)) * (W - 24);
				const y = H - 14 - ((m - min) / (max - min || 1)) * (H - 34);
				return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`;
			})
			.join(' ');
	});
	const dots = $derived.by(() => {
		const min = Math.min(...seq), max = Math.max(...seq);
		return seq.map((m, i) => ({
			x: 12 + (i / (seq.length - 1)) * (W - 24),
			y: H - 14 - ((m - min) / (max - min || 1)) * (H - 34),
			sw: swaraOf(i < dna.arohana.length ? dna.arohana[i] : dna.avarohana[i - dna.arohana.length + 1])
		}));
	});

	function keyKind(pc) {
		return pc.length > 1 ? 'black' : 'white';
	}

	/** @param {KeyboardEvent} e */
	function onKey(e) {
		const map = { a: 'C', w: 'Db', s: 'D', e: 'Eb', d: 'E', f: 'F', t: 'F#', g: 'G', y: 'Ab', h: 'A', u: 'Bb', j: 'B', k: 'C5' };
		const v = map[e.key?.toLowerCase()];
		if (!v || e.metaKey || e.ctrlKey || e.target?.tagName === 'INPUT') return;
		if (v === 'C5') return hit('C', 5);
		if (present.has(v)) hit(v);
	}
</script>

<svelte:window onkeydown={onKey} />

<div class="swara">
	<div class="contour" aria-hidden="true">
		<svg viewBox="0 0 {W} {H}" preserveAspectRatio="none">
			<path d={path} />
		</svg>
		<div class="labels">
			{#each dots as d, i}
				<span style="left:{(d.x / W) * 100}%; top:{(d.y / H) * 100}%" class:lit={player.lastPc === parseNote(d.sw.note)?.pc}>{d.sw.s}</span>
			{/each}
		</div>
		<div class="legend"><span>ārohana · ascent</span><span>avarohana · descent</span></div>
	</div>

	<div class="keys" role="group" aria-label="Play the notes of this raga">
		{#each CHROMA as pc}
			{@const sw = swaraOf(pc + '4')}
			{@const on = present.has(pc)}
			<button
				class="key {keyKind(pc)}"
				class:off={!on}
				class:vadi={pc === vadiPc}
				class:samvadi={pc === samPc}
				class:lit={on && player.lastPc === pc}
				class:pressed={pressed === pc + 4}
				disabled={!on}
				onclick={() => hit(pc)}
				aria-label="{sw.s}{pc === vadiPc ? ', vadi (king note)' : pc === samPc ? ', samvadi (minister note)' : ''}{on ? '' : ' (not in this raga)'}"
			>
				<span class="d deva">{sw.d}</span>
				<span class="s">{sw.s}</span>
				{#if pc === vadiPc}<span class="tag">vadi</span>{:else if pc === samPc}<span class="tag">samvadi</span>{/if}
			</button>
		{/each}
		<button class="key white" class:pressed={pressed === 'C5'} class:lit={player.lastPc === 'C'} onclick={() => hit('C', 5)} aria-label="Upper Sa">
			<span class="d deva">सां</span><span class="s">Sa′</span>
		</button>
	</div>

	<div class="row">
		<button class="btn solid" onclick={() => { ensureAudio(); playScale(dna, voice); }}>
			<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a.6.6 0 0 0 .9.5l10.2-6.5a.6.6 0 0 0 0-1L8.9 5a.6.6 0 0 0-.9.5z" /></svg>
			Play ascent &amp; descent
		</button>
		<div class="seg" role="radiogroup" aria-label="Voice">
			<button role="radio" aria-checked={voice === 'pluck'} onclick={() => (voice = 'pluck')}>Plucked string</button>
			<button role="radio" aria-checked={voice === 'flute'} onclick={() => (voice = 'flute')}>Bansuri</button>
		</div>
		<span class="hint muted">Tip: play it from your keyboard, A to K</span>
	</div>
</div>

<style>
	.swara { display: grid; gap: 1.4rem; }
	.contour { position: relative; height: 150px; padding: 0 0 22px; }
	.contour svg { width: 100%; height: 128px; }
	.contour path { fill: none; stroke: var(--accent); stroke-width: 2; stroke-linejoin: round; vector-effect: non-scaling-stroke; }
	.labels { position: absolute; inset: 0 0 22px; height: 128px; }
	.labels span {
		position: absolute; transform: translate(-50%, -50%);
		background: var(--paper); border: 1px solid var(--line); border-radius: 999px;
		font-size: 0.72rem; padding: 0.05rem 0.4rem; line-height: 1.5; transition: 0.15s; white-space: nowrap;
	}
	.labels span.lit { background: var(--accent); color: #fff8ec; transform: translate(-50%, -50%) scale(1.25); }
	.legend { position: absolute; bottom: 0; left: 0; right: 0; display: flex; justify-content: space-between; font-size: 0.72rem; letter-spacing: 0.14em; text-transform: uppercase; color: var(--muted); }

	.keys { display: grid; grid-template-columns: repeat(13, minmax(0, 1fr)); gap: 4px; }
	.key {
		position: relative; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; gap: 0.1rem;
		height: 132px; border: 1px solid var(--line); border-radius: 0 0 10px 10px; cursor: pointer;
		background: linear-gradient(to bottom, var(--paper), color-mix(in oklab, var(--paper) 85%, var(--haldi)));
		padding-bottom: 0.6rem; transition: transform 0.12s, background 0.2s, box-shadow 0.2s;
		box-shadow: 0 3px 0 color-mix(in oklab, var(--ink) 20%, transparent);
	}
	.key.black { background: linear-gradient(to bottom, color-mix(in oklab, var(--ink) 88%, var(--accent)), var(--ink)); color: var(--paper); height: 108px; }
	.key.off { opacity: 0.18; cursor: not-allowed; box-shadow: none; }
	.key .d { font-size: 1.25rem; line-height: 1; }
	.key .s { font-size: 0.72rem; opacity: 0.8; }
	.key .tag { position: absolute; top: 0.45rem; font-size: 0.58rem; letter-spacing: 0.08em; text-transform: uppercase; background: var(--haldi); color: #2a1a0b; padding: 0.05rem 0.3rem; border-radius: 3px; }
	.key.samvadi .tag { background: var(--jade); }
	.key.vadi { border-color: var(--vermilion); border-width: 2px; }
	.key.lit, .key.pressed { transform: translateY(3px); box-shadow: 0 0 0 transparent; background: var(--accent); color: #fff8ec; }
	.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.8rem 1rem; }
	.seg { display: inline-flex; border: 1px solid var(--line); border-radius: 999px; padding: 3px; }
	.seg button { border: 0; background: transparent; border-radius: 999px; padding: 0.4em 0.9em; cursor: pointer; font-size: var(--step--1); color: var(--muted); }
	.seg button[aria-checked='true'] { background: var(--ink); color: var(--paper); }
	.hint { font-size: 0.78rem; }
	@media (max-width: 640px) {
		.keys { gap: 2px; }
		.key { height: 100px; border-radius: 0 0 6px 6px; }
		.key.black { height: 84px; }
		.key .d { font-size: 0.95rem; }
		.key .s { font-size: 0.6rem; }
		.key .tag { font-size: 0.48rem; padding: 0 0.15rem; }
		.hint { display: none; }
	}
</style>
