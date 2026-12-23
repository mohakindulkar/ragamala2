<script>
	// The whole family on one painted cloth. Rāgamālā means "garland of ragas", so the six ragas are
	// strung along one creeper in the order of the year; below each hang its raginis and their sons.
	import { onMount } from 'svelte';
	import { cubicOut } from 'svelte/easing';
	import { RAGAS } from './ragas.js';
	import { media, sound, play, stop } from './sound.svelte.js';
	import { list, t } from './tongue.svelte.js';
	import Stop from './Stop.svelte';

	/** @typedef {typeof RAGAS[number]} Raga */
	/** @type {{ raga: Raga, ragini: string, onpick: (r: Raga, ragini: string) => void, onclose: () => void }} */
	let { raga, ragini, onpick, onclose } = $props();

	const row = $derived(raga.raginis.findIndex((r) => r.name === ragini));
	const chosen = $derived(raga.raginis[row]);
	const sons = $derived(list((chosen?.sons ?? []).map((s) => {
		const change = t(s.change);
		return change ? `${t(s.name)} (${change[0].toLowerCase()}${change.slice(1, -1)})` : t(s.name);
	})));

	/** "komal Re", word by word. @param {string} n */
	const note = (n) => n.split(' ').map((w) => t(w)).join(' ');

	/** @type {HTMLElement} */
	let cloth;
	/** @type {HTMLElement} */
	let panel;

	onMount(() => {
		panel.focus({ preventScroll: true });
		show('instant');
	});

	/** Brings the chosen raga's strand to the middle where the garland is wider than the screen. @param {ScrollBehavior} behavior */
	function show(behavior) {
		const strand = /** @type {HTMLElement} */ (cloth.children[RAGAS.indexOf(raga)]);
		cloth.scrollTo({ left: strand.offsetLeft - (cloth.clientWidth - strand.clientWidth) / 2, behavior });
	}

	/** @param {Raga} r @param {string} name */
	function pick(r, name) {
		onpick(r, name);
		requestAnimationFrame(() => show(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'));
	}

	/** The cloth unrolls from above. @param {Element} _ */
	function unroll(_, { duration = 800 } = {}) {
		return {
			duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : duration,
			easing: cubicOut,
			css: (/** @type {number} */ t) => `clip-path: inset(0 0 ${(1 - t) * 100}% 0)`
		};
	}
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape') onclose(); }} />

<div class="family" role="dialog" aria-modal="true" aria-label={t('Family tree')} tabindex="-1" bind:this={panel} transition:unroll>
	<header>
		<p>{t('Each raga has a season, five wives (raginis) and sons (ragaputras).')} <span class="hint">{t('Tap one to meet them.')}</span></p>
		<button class="close" onclick={onclose}>{t('Close')}</button>
	</header>

	<div class="cloth" bind:this={cloth}>
		{#each RAGAS as r, i (r.id)}
			{@const mine = r === raga}
			<section class:mine style:--bloom={r.bloom} style:--i={i}>
				<svg class="creeper" viewBox="0 0 100 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0 4C25 22 75 22 100 4" /></svg>
				<svg class="sprig" viewBox="-50 -30 100 60" aria-hidden="true"><use href="#double-leafs" transform="translate(-22 -18) scale(0.45)" /></svg>

				<div class="strand">
					<button class="raga" class:chosen={mine && row < 0} aria-pressed={mine && row < 0} onclick={() => pick(r, '')}>
						<img src={media(`img/${r.id}-small.webp`)} alt="" width="320" height="480" />
						<span><b>{t(r.name)}</b>{t(r.season)}{#if t(r.english) !== t(r.season)}<br />{t(r.english)}{/if}</span>
					</button>
					{#each r.raginis as g, n (g.name)}
						<button class="ragini" class:lit={mine && n <= row} class:chosen={mine && n === row} aria-pressed={mine && n === row} style:--n={n} onclick={() => pick(r, g.name)}>
							<svg viewBox="0 0 334 290" aria-hidden="true"><use href="#lotus" width="334" height="366" /></svg>
							<span><b>{t(g.name)}</b>{#if g.sons.length}<small>{g.sons.map((s) => t(s.name)).join(', ')}</small>{/if}</span>
						</button>
					{/each}
				</div>
			</section>
		{/each}
	</div>

	<div class="caption" aria-live="polite">
		{#key ragini || raga.id}
			<div>
				<h2>{t(chosen?.name ?? raga.name)}</h2>
				<p>{chosen ? t(chosen.story) || t('The archive has no story for {name} yet.', { name: chosen.name }) : t(raga.description)}</p>
			</div>
			<p>
				{#if chosen}
					{t('A ragini of {raga}, for {english}.', { raga: raga.name, english: raga.english })} {t(chosen.change)}
					{#if sons}{t(chosen.sons.length > 1 ? 'Sons: {sons}.' : 'Son: {sons}.', { sons })}{/if}
				{:else}
					{t('The raga of {season}, {english}, heard {time}. Notes: {notes}. The main note is {vadi}.', { season: raga.season, english: raga.english, time: raga.time, notes: raga.notes.map(note).join(', '), vadi: note(raga.vadi) })}
				{/if}
			</p>
		{/key}
		<div class="act">
			{#if sound.raga}
				<Stop label={t('Stop {raga}', { raga: raga.name })} onclick={stop} />
			{:else}
				<Stop start label={t('Hear {raga}', { raga: raga.name })} onclick={() => play(raga.id)} />
			{/if}
			<button class="forward" onclick={onclose}>{t('See {raga}’s painting', { raga: raga.name }).replace('s’s', 's’')}</button>
		</div>
	</div>
</div>

<style>
	/* A dark lotus cloth, like the painted hangings behind a shrine. */
	.family {
		--night: #1d2c22;
		position: absolute; inset: 0; z-index: 2; display: grid; grid-template-rows: auto 1fr var(--floor);
		background: var(--night); color: var(--milk); outline: 0;
	}
	.family:focus-visible { box-shadow: none; }
	header { display: flex; align-items: center; justify-content: space-between; gap: 1.5rem; padding: 0.7rem 1rem 0.7rem clamp(1.25rem, 3vw, 3rem); background: var(--haldi); color: var(--ink); border-bottom: 3px solid var(--sindoor); }
	.close { flex: none; padding: 0.3em 0.9em 0.2em; background: var(--milk); border: 2px solid var(--sindoor); font-family: var(--display); font-size: 1.25rem; line-height: 1.3; }
	.close:hover { background: var(--ink); color: var(--milk); }

	.cloth { position: relative; display: grid; grid-template-columns: repeat(6, minmax(196px, 1fr)); min-height: 0; container-type: size; overflow: auto; overscroll-behavior: contain; padding: 0 clamp(0.5rem, 1.5vw, 1.5rem); scrollbar-color: var(--haldi) transparent; }
	/* Everything on the garland is sized from here, so it fills a small laptop and a large screen alike. */
	section { position: relative; min-width: 0; font-size: clamp(16px, min(1.25cqw, 3.05cqh), 32px); }

	/* One creeper runs through all six. */
	.creeper { position: absolute; left: 2.1em; top: 0.2em; width: 100%; height: 1.6em; overflow: visible; }
	.creeper path { fill: none; stroke: #6f9a4c; stroke-width: 4; vector-effect: non-scaling-stroke; }
	section:last-child :is(.creeper, .sprig) { display: none; }
	.sprig { position: absolute; left: calc(50% + 0.6em); top: 0.35em; width: 3em; fill: #6f9a4c; }

	.strand {
		height: 100%; min-height: 21.5em; display: grid; grid-template-rows: auto repeat(5, minmax(2.75em, min(4.6em, (100cqh - 12.8em) / 5))); align-content: start; padding: 2.1em 0 0.5em; isolation: isolate;
		transform-origin: 2.1em 0; animation: sway calc(6s + var(--i) * 0.7s) calc(var(--i) * -1.3s) ease-in-out infinite alternate;
	}
	@keyframes sway { from { rotate: -0.45deg; } to { rotate: 0.45deg; } }

	button.raga, button.ragini { position: relative; display: flex; align-items: center; gap: 0.6em; text-align: left; line-height: 1.25; }
	.raga { gap: 0.5em; padding-bottom: 0.5em; white-space: nowrap; }
	.raga img { width: 6em; height: auto; border: 2px solid var(--sindoor); position: relative; transition: scale 0.3s; }
	.raga span { font-size: 1em; }
	b { display: block; font-family: var(--display); font-weight: 400; font-size: 1.25em; line-height: 1.15; white-space: nowrap; }
	small { white-space: nowrap; }
	.raga b { font-size: 1.3em; line-height: 1.1; }
	:global(html[lang='ta']) .raga b { font-size: 1.1em; }
	:global(html[lang='ta']) .raga img { width: 5em; }
	small { display: block; font-size: 1em; line-height: 1.2; color: #cfdcb8; }

	/* The strand each ragini hangs from; it turns gold from the raga down to the chosen one. */
	.ragini::before { content: ''; position: absolute; z-index: -1; left: calc(2.1em - 1.5px); top: -50%; height: 100%; width: 3px; background: #6f9a4c; transform-origin: top; animation: grow 0.35s calc(0.45s + var(--n) * 0.16s) ease-out backwards; transition: background 0.3s; }
	.lit::before { background: var(--haldi); }
	.ragini svg { position: relative; flex: none; width: 2.7em; margin-left: 0.75em; margin-right: 0.1em; color: var(--bloom); overflow: visible; transition: scale 0.35s cubic-bezier(0.2, 1.8, 0.4, 1); animation: bloom 0.6s calc(0.6s + var(--n) * 0.16s) cubic-bezier(0.2, 1.7, 0.4, 1) backwards; }
	.ragini span { animation: appear 0.5s calc(0.7s + var(--n) * 0.16s) backwards; }
	@keyframes grow { from { transform: scaleY(0); } }
	@keyframes bloom { from { transform: scale(0); } }
	@keyframes appear { from { opacity: 0; } }

	.raga:hover b, .ragini:hover b { text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 0.2em; }
	.ragini:hover svg, .ragini.chosen svg { scale: 1.2; }
	.chosen b { color: #ffd35c; }
	.raga.chosen img, .mine .raga img { border-color: #ffd35c; }
	.cloth button:focus-visible { outline-color: #ffd35c; outline-offset: -2px; box-shadow: none; }

	.caption {
		display: grid; grid-template-columns: 1fr 1.25fr auto; align-items: center; gap: 2.5rem; min-height: 0;
		padding: 0 clamp(1.25rem, 3vw, 3rem); background: var(--stone); color: var(--ink); border-top: 3px solid var(--sindoor);
	}
	.caption > * { animation: appear 0.4s; }
	.caption > div:first-child { height: 8rem; }
	h2 { font-size: 3rem; height: 1.42em; padding-top: 0.12em; white-space: nowrap; }
	.act { display: grid; justify-items: center; gap: 0.6rem; }

	@media (max-height: 520px) and (min-aspect-ratio: 1/1) {
		.family { grid-template-rows: auto 1fr 7rem; }
		header { padding-block: 0.3rem; }
		header p { font-size: 1rem; line-height: 1.25; }
		.caption { gap: 1.25rem; font-size: 1rem; line-height: 1.3; }
		.caption > div:first-child { height: auto; }
		h2 { font-size: 1.75rem; }
		.act .forward { font-size: 1.125rem; }
		.raga img { width: 5em; }
	}
	@media (max-aspect-ratio: 1/1) {
		.family { grid-template-rows: auto 1fr auto; }
		header { padding: 0.6rem 0.75rem 0.6rem 1.25rem; gap: 0.75rem; }
		header p { font-size: 1rem; line-height: 1.3; }
		.strand { grid-template-rows: auto repeat(5, minmax(2.75em, 4em)); min-height: 0; padding-top: 1.8em; }
		.raga img { width: 5.2em; }
		.hint { display: none; }
		/* Always tall enough for the longest story, so the garland never jumps. */
		.caption { grid-template: auto 1fr auto / 1fr; gap: 0.35rem; height: 16.5rem; padding: 0.4rem 1.25rem max(0.9rem, env(safe-area-inset-bottom)); align-items: start; font-size: 1rem; line-height: 1.35; }
		.caption > div:first-child { height: auto; }
		h2 { font-size: 2.125rem; }
		.act :global(.sound) { background: none; box-shadow: none; }
		.act :global(.sound b) { display: none; }
		.act { grid-template-columns: auto 1fr; align-items: center; justify-items: stretch; gap: 1rem; }
		.act .forward { font-size: 1.1875rem; padding-inline: 0.5em; }
	}
	@media (max-aspect-ratio: 1/1) and (min-width: 620px) {
		/* An upright tablet has room for two rows of three. */
		.cloth { grid-template-columns: repeat(3, 1fr); }
		.strand { grid-template-rows: auto repeat(5, minmax(2.75em, 3.4em)); }
		section { font-size: clamp(16px, min(2.5cqw, 1.7cqh), 28px); }
		section:nth-child(3) :is(.creeper, .sprig) { display: none; }
		.caption { height: 13rem; }
	}
</style>
