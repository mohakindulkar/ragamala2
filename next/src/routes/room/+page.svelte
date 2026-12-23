<script>
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { afterNavigate, pushState, replaceState } from '$app/navigation';
	import { onMount, tick } from 'svelte';
	import { fade } from 'svelte/transition';
	import { RAGAS, ragaById, ragaForToday } from '$lib/ragas.js';
	import { media, sound, play, stop, loudness } from '$lib/sound.svelte.js';
	import Family from '$lib/Family.svelte';
	import Leaf from '$lib/Leaf.svelte';
	import Vine from '$lib/Vine.svelte';
	import Weather from '$lib/Weather.svelte';
	import Stop from '$lib/Stop.svelte';
	import { t } from '$lib/tongue.svelte.js';

	let raga = $state.raw(RAGAS[0]);
	let ready = $state(false);
	let fresh = $state(true); // the painting is still the one we walked in to
	let returning = $state(false); // coming back from the scan page: skip the entrance
	/** @type {HTMLElement} */
	let scene;
	/** @type {ReturnType<typeof Weather> | undefined} */
	let weather;
	/** @type {Record<string, HTMLElement>} */
	const parts = {};
	/** @type {Record<string, string[]>} */
	let strings = $state({ tanpura: [], sitar: [] });

	// Where the painted strings run, in each picture's own pixels: [nut x, bridge x], then the two heights.
	const STRUNG = /** @type {const} */ ({
		tanpura: { box: '0 0 506 1410', top: 292, end: 1174, runs: [[262, 266], [274, 281], [288, 297], [300, 312]] },
		sitar: { box: '0 0 498 1364', top: 190, end: 1130, runs: [[130, 117], [141, 126], [152, 134], [162, 142]] }
	});

	afterNavigate(({ from }) => { if (from?.route.id === '/scan') returning = true; });

	const index = $derived(RAGAS.indexOf(raga));
	const before = $derived(RAGAS[(index + 5) % 6]);
	const after = $derived(RAGAS[(index + 1) % 6]);

	const quiet = ['tanpura', 'tabla', 'pakhawaj'];
	const leads = /** @type {const} */ (['sitar', 'flute']);

	onMount(() => {
		// Not page.url: after Back it still holds the raga we first came in with.
		raga = ragaById(new URLSearchParams(location.search).get('raga')) ?? ragaForToday();
		shown = raga;
		ready = true;
		// Everything that moves while a raga plays follows the loudness of the recording.
		let frame = 0, level = 0, calm = 0, n = 0, lastBurst = 0;
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const move = () => {
			frame = requestAnimationFrame(move);
			// Every second frame is plenty for a swaying string, and halves the work on phones.
			if (++n % 2 || (!sound.raga && level < 0.002)) return;
			const heard = sound.raga ? loudness() : 0;
			level += (heard - level) * 0.5;
			calm += (heard - calm) * 0.08;
			scene.style.setProperty('--level', level.toFixed(2));
			for (const [id, s] of Object.entries(STRUNG)) {
				const on = sound.ensemble.includes(id);
				strings[id] = on ? s.runs.map(([x1, x2], i) => {
					const bend = Math.sin(n * (1.9 + i * 0.37)) * Math.min(1, level * 2.4) * 16;
					return `M${x1} ${s.top}Q${(x1 + x2) / 2 + bend} ${(s.top + s.end) / 2} ${x2} ${s.end}`;
				}) : [];
			}
			// A struck or blown note throws petals from the instrument that leads.
			if (heard > calm * 1.35 + 0.03 && n - lastBurst > 14 && sound.raga) {
				lastBurst = n;
				const box = parts[sound.lead].getBoundingClientRect();
				const [fx, fy] = sound.lead === 'sitar' ? [0.35, 0.8] : [0.12, 0.4];
				weather?.burst(box.left + box.width * fx, box.top + box.height * fy, raga.bloom, 5);
			}
		};
		if (!still) move();
		return () => { cancelAnimationFrame(frame); stop(); };
	});

	const painting = (/** @type {typeof RAGAS[number]} */ r) => media(`img/${r.id}-main.webp`);
	// The page lying in the album, and the one being turned over it.
	let shown = $state.raw(RAGAS[0]);
	let leaf = $state.raw(/** @type {{ image: HTMLImageElement, back: boolean } | null} */ (null));

	// The neighbours are fetched ahead, so a turn never waits for its painting.
	$effect(() => { if (ready) for (const r of [before, after]) new Image().src = painting(r); });

	/** Turns the album to another raga; `dir` is 1 for onwards, -1 for back. @param {typeof RAGAS[number]} r @param {number} dir */
	async function turnTo(r, dir) {
		const old = raga;
		fresh = false;
		raga = r;
		replaceState(`?raga=${r.id}`, page.state);
		if (sound.raga) play(r.id);

		// A page still in the air lands at once.
		leaf = null;
		shown = old;
		if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
			const [above, below] = (dir > 0 ? [old, r] : [r, old]).map((one) => Object.assign(new Image(), { src: painting(one) }));
			const loaded = Promise.all([above.decode(), below.decode()]).then(() => true, () => false);
			const quick = await Promise.race([loaded, new Promise((done) => setTimeout(() => done(false), 800))]);
			if (raga !== r) return;
			// On a slow connection the painting simply changes when it arrives.
			if (quick) leaf = { image: above, back: dir < 0 };
			if (quick && dir < 0) return;
		}
		shown = r;
	}

	let ragini = $state('');
	const family = $derived(!!page.state.family);
	const zoom = $derived(!!page.state.zoom);

	// Rolling the tree up steps back to the address from before; keep it on the raga chosen meanwhile.
	$effect(() => {
		const here = `?raga=${raga.id}`;
		if (ready && !family && location.search !== here) tick().then(() => replaceState(here, {}));
	});

	/** Unrolls the family tree. It is a history step, so the Back button rolls it up again. @param {string} [name] */
	function openFamily(name = '') {
		ragini = name;
		pushState('', { family: true });
	}

	/** @param {typeof RAGAS[number]} r @param {string} name */
	function pick(r, name) {
		ragini = name;
		if (r !== raga) turnTo(r, 1);
	}

	/** @param {'sitar' | 'flute'} lead */
	function tap(lead) {
		if (sound.raga && sound.lead === lead) stop();
		else play(raga.id, lead);
	}
</script>

<svelte:window onkeydown={(e) => { if (e.key === 'Escape' && zoom) history.back(); }} />

<svelte:head><title>{t(raga.name)} | {t('Rāgamālā')}</title></svelte:head>

{#snippet strung(/** @type {'tanpura' | 'sitar'} */ id)}
	<svg class="strings" viewBox={STRUNG[id].box} aria-hidden="true">{#each strings[id] as d}<path {d} />{/each}</svg>
{/snippet}

<main bind:this={scene} class:playing={sound.raga} class:entering={!returning} style:--light={raga.light}>
	<div class="view" inert={family || zoom}>
		<div class="stage">
			<img class="wall" src={media('img/baithak-bg.webp')} alt="" />
			<div class="light"></div>
			<Vine {raga} open={ready && !!sound.raga} onpick={openFamily} />
			{#if ready}
				<button class="folio" class:fresh onclick={() => pushState('', { zoom: true })} aria-label={t('See the painting of {raga} full screen', { raga: raga.name })}>
					<img src={painting(shown)} alt={t('Painting of raga {raga}', { raga: raga.name })} />
				</button>
			{/if}
			{#each quiet as id}
				<div class="instrument {id}" class:on={sound.ensemble.includes(id)}>
					<img src={media(`img/instrument-${id}.webp`)} alt="" />
					{#if id === 'tanpura'}{@render strung(id)}{/if}
				</div>
			{/each}
			{#each leads as id}
				<button class="instrument {id}" aria-label={t(id)} class:on={sound.ensemble.includes(id)} aria-pressed={sound.ensemble.includes(id)} onclick={() => tap(id)} bind:this={parts[id]}>
					<img src={media(`img/instrument-${id}.webp`)} alt="" />
					{#if id === 'sitar'}{@render strung(id)}{/if}
				</button>
			{/each}
			{#if leaf}
				{#key leaf}
					<div class="over"><Leaf image={leaf.image} back={leaf.back} ondone={() => { shown = raga; leaf = null; }} /></div>
				{/key}
			{/if}
		</div>
		<Weather bind:this={weather} season={raga.season} amount={sound.raga ? 1 : 0.22} />

		<button class="turn prev" onclick={() => turnTo(before, -1)} aria-label={t('Previous raga, {raga}', { raga: before.name })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" /></svg></button>
		<button class="turn next" onclick={() => turnTo(after, 1)} aria-label={t('Next raga, {raga}', { raga: after.name })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8" /></svg></button>

		<a class="tag home" href="{base}/">{t('Rāgamālā')}</a>
		<button class="tag tree" onclick={() => openFamily()}>{t('Family tree')}</button>
	</div>

	<section class="floor" class:ready inert={family || zoom}>
		<div>
			{#key raga}
				<h1>{t(raga.name)}</h1>
				<p>{t(raga.description)}</p>
			{/key}
		</div>
		<div class="status" aria-live="polite">
			{#if sound.failed}
				<p>{t('The recording didn’t load. Check your connection and tap the instrument again.')}</p>
			{:else if sound.raga}
				<Stop bare label={t('Stop')} onclick={stop} />
				<p>{t('Playing {lead}, with {a} and {b}.', { lead: sound.ensemble[0], a: sound.ensemble[1], b: sound.ensemble[2] })} <span class="bloomed">{t('Tap a flower to meet a ragini.')}</span></p>
			{:else}
				<p>{t('Tap the sitar or the flute to hear {raga}.', { raga: raga.name })}</p>
			{/if}
		</div>
		<a class="forward" href="{base}/scan/?raga={raga.id}">{t('Scan this painting')}</a>
	</section>

	{#if zoom}
		<!-- svelte-ignore a11y_autofocus -->
		<button class="zoom" autofocus onclick={() => history.back()} aria-label={t('Close')} transition:fade={{ duration: 250 }}>
			<img src={painting(raga)} alt={t('Painting of raga {raga}', { raga: raga.name })} />
			<span class="tag">{t('Close')}</span>
		</button>
	{/if}
	{#if family}<Family {raga} {ragini} onpick={pick} onclose={() => history.back()} />{/if}
</main>

<style>
	/* The caption has a fixed height: the room above must never resize with the words below. */
	main { --floor: 9.25rem; display: grid; grid-template-rows: 1fr var(--floor); height: 100dvh; min-height: 21rem; background: var(--stone); --level: 0; overflow: clip; position: relative; }
	/* clip, not hidden: focusing an instrument at the edge must not scroll the room sideways. */
	.view { position: relative; overflow: clip; container-type: size; background: #34411f; }

	/* The stage keeps the wall painting's proportions, so everything on it stays put.
	   Its lowest 15% is bare floor, which the caption replaces. It is sized by height alone, so its top
	   always shows; in a wide window only the wall behind it grows, from the same floor line. */
	.stage { position: absolute; left: 50%; top: 100%; translate: -50% -85%; width: 218cqh; aspect-ratio: 1920 / 1034; transform-origin: 50% 45%; }
	.stage > :global(*) { position: absolute; }
	.wall, .light { left: 50%; top: 85%; translate: -50% -85%; width: max(100cqw, 219cqh); aspect-ratio: 1920 / 1034; }
	/* While a raga plays the room takes on its light. */
	.light { background: radial-gradient(circle at 50% 42%, #fff7d8 8%, var(--light) 48%, color-mix(in oklab, var(--light) 70%, #14122e)); mix-blend-mode: multiply; opacity: 0; transition: opacity 1.8s, background 1s; }
	.playing .light { opacity: 0.88; }

	.folio, .over { left: 38%; top: 9.75%; width: 24%; aspect-ratio: 1066 / 1600; }
	.over { pointer-events: none; }
	.folio { cursor: zoom-in; view-transition-name: folio; box-shadow: 0 0.4vw 1.6vw rgb(20 25 10 / 0.55); }
	.folio img { width: 100%; height: 100%; }
	.zoom { position: fixed; inset: 0; z-index: 3; display: grid; place-items: center; background: rgb(24 15 8 / 0.9); cursor: zoom-out; }
	.zoom:focus-visible { outline: 0; box-shadow: none; }
	.zoom img { max-width: 100vw; height: min(100dvh, 150vw); animation: come-close 0.45s cubic-bezier(0.2, 1.1, 0.4, 1); }
	.zoom .tag { right: 1rem; }
	@keyframes come-close { from { transform: scale(0.62); } }

	.instrument { transform-origin: 50% 90%; }
	.on { will-change: rotate, translate, scale; }
	.instrument img { width: 100%; height: 100%; transition: opacity 0.6s, filter 0.6s; }
	.playing .instrument:not(.on) img { opacity: 0.4; filter: saturate(0.6); }
	.on img { filter: drop-shadow(0 0 7px #ffe9a0); }
	/* The halo pulses by opacity alone, which stays smooth on phones. */
	.instrument::before { content: ''; position: absolute; inset: -22% -45%; background: radial-gradient(closest-side, #ffeaa6, transparent); opacity: 0; pointer-events: none; }
	.instrument.on::before { opacity: calc(var(--level) * 1.5); }
	.instrument > img { position: relative; }
	.strings { position: absolute; inset: 0; width: 100%; height: 100%; }
	.strings path { fill: none; stroke: #fff6cf; stroke-width: 3; opacity: 0.85; }

	.tanpura { height: 66%; aspect-ratio: 506 / 1410; left: 14.5%; bottom: 18.5%; rotate: -13deg; }
	.sitar { height: 62%; aspect-ratio: 498 / 1364; right: 16%; bottom: 17%; rotate: 10deg; }
	.pakhawaj { width: 13%; aspect-ratio: 700 / 416; left: 26.5%; bottom: 17%; }
	.tabla { width: 12%; aspect-ratio: 700 / 394; left: 61%; bottom: 17.5%; }
	.flute { width: 19%; aspect-ratio: 700 / 146; left: 40.5%; bottom: 15.6%; }
	.flute img { rotate: -7deg; }

	.sitar.on { rotate: calc(10deg + var(--level) * 3deg); }
	.tanpura.on { rotate: calc(-13deg - var(--level) * 1.5deg); }
	.flute.on { translate: 0 calc(-4% - var(--level) * 45%); }
	.tabla.on, .pakhawaj.on { scale: 1 calc(1 + var(--level) * 0.14); }

	/* Walking in: the wall settles, the painting unrolls, the players set down their instruments. */
	.entering .stage { animation: settle 1.5s cubic-bezier(0.2, 0.8, 0.2, 1) backwards; }
	.entering .fresh { animation: unroll 1.1s 0.35s cubic-bezier(0.5, 0, 0.2, 1) backwards; }
	.entering .instrument { animation: set-down 0.95s cubic-bezier(0.2, 1.35, 0.4, 1) backwards; }
	.entering .tanpura { --from: -40cqw 0; animation-delay: 0.55s; }
	.entering .sitar { --from: 40cqw 0; animation-delay: 0.7s; }
	.entering .pakhawaj { --from: 0 -60cqh; animation-delay: 0.95s; }
	.entering .tabla { --from: 0 -60cqh; animation-delay: 1.1s; }
	.entering .flute { --from: 0 40cqh; animation-delay: 1.3s; }
	@keyframes settle { from { transform: scale(1.35); } }
	@keyframes unroll { from { clip-path: inset(-2% -10% 100%); } to { clip-path: inset(-2% -10% -10%); } }
	@keyframes set-down { from { translate: var(--from); } }

	/* No labels: before anything plays, the two instruments you can tap pop up together, the way they do under the pointer. */
	main:not(.playing) :is(.sitar, .flute) img { animation: 5.5s 1.6s ease-in-out infinite; }
	main:not(.playing) .sitar img { animation-name: stir; transform-origin: 50% 90%; }
	main:not(.playing) .flute img { animation-name: hop; }
	@keyframes stir { 0%, 24%, 100% { transform: none; } 5% { transform: scale(1.09) rotate(3deg); } 10% { transform: scale(1.09) rotate(-2.4deg); } 15% { transform: scale(1.09) rotate(1.2deg); } 19% { transform: scale(1.09); } }
	@keyframes hop { 0%, 24%, 100% { transform: none; } 5% { transform: translateY(-32%) scale(1.12) rotate(-3deg); } 10% { transform: translateY(-28%) scale(1.12) rotate(2.4deg); } 15% { transform: translateY(-28%) scale(1.12) rotate(-1.2deg); } 19% { transform: translateY(-28%) scale(1.12); } }

	/* Under the pointer they pop up towards you. */
	button.instrument { transition: scale 0.4s cubic-bezier(0.2, 1.9, 0.4, 1); }
	button.instrument::after { content: ''; position: absolute; inset: -0.9rem; } /* a thin flute needs a finger-sized target */
	button.flute { transform-origin: 50% 50%; }
	button.flute img { transition: opacity 0.6s, filter 0.3s, translate 0.4s cubic-bezier(0.2, 1.9, 0.4, 1); }
	main.playing button.instrument:not(.on) img { opacity: 0.6; }
	button.instrument:focus-visible { outline: 0; box-shadow: none; scale: 1.09; }
	main button.instrument:focus-visible img { opacity: 1; filter: drop-shadow(0 0 3px var(--ink)) drop-shadow(0 0 9px #fff3b8); }
	@media (hover: hover) {
		button.sitar:hover { scale: 1.09; }
		button.flute:hover { scale: 1.12; }
		button.flute:hover img { translate: 0 -28%; }
		main button.instrument:hover img { animation: none; opacity: 1; filter: drop-shadow(0 0.5rem 0.6rem rgb(30 15 0 / 0.45)) drop-shadow(0 0 8px #ffe9a0); }
	}
	button.instrument:active { scale: 0.97; }

	.turn {
		position: absolute; top: 42%; width: 3.25rem; height: 3.25rem; border-radius: 50%;
		background: var(--milk); border: 2px solid var(--sindoor); display: grid; place-items: center; transition: background 0.15s, scale 0.3s cubic-bezier(0.2, 1.8, 0.4, 1);
	}
	.turn:hover { background: var(--haldi); scale: 1.12; }
	.turn:active { scale: 0.92; }
	.turn svg { width: 1.5rem; fill: none; stroke: currentColor; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
	.prev { left: calc(50% - 33cqh - 3.25rem); }
	.next { right: calc(50% - 33cqh - 3.25rem); }

	.tag { position: absolute; top: 1rem; padding: 0.3em 0.8em 0.2em; background: var(--haldi); border: 2px solid var(--sindoor); font-family: var(--display); font-size: 1.375rem; line-height: 1.3; text-decoration: none; }
	.home { left: 1rem; }
	.tree { right: 4.5rem; }
	.tag:hover { background: var(--milk); }

	.floor {
		position: relative; padding: 0 clamp(1.25rem, 3vw, 3rem); overflow: hidden;
		display: grid; grid-template-columns: 1fr 1fr 1fr; align-items: center; gap: 2rem;
		background: var(--stone); border-top: 3px solid var(--sindoor); opacity: 0;
	}
	.floor.ready { opacity: 1; }
	.floor > div:first-child { height: 8rem; }
	h1 { font-size: 3rem; height: 1.42em; padding-top: 0.12em; animation: write 0.8s 0.1s cubic-bezier(0.4, 0, 0.3, 1) backwards; }
	h1 + p { animation: write 0.8s 0.35s ease-out backwards; }
	@keyframes write { from { clip-path: inset(-20% 100% -20% 0); } to { clip-path: inset(-20% -2% -20% 0); } }
	.status { display: flex; align-items: center; justify-content: center; gap: 1rem; text-align: center; }
	.playing .status { text-align: left; }
	.bloomed { display: block; }
	.floor .forward { justify-self: end; }

	@media (max-height: 520px) and (min-aspect-ratio: 1/1) {
		main { --floor: 5rem; }
		.floor > div:first-child { height: auto; }
		h1 { font-size: 2.25rem; }
		h1 + p, .bloomed { display: none; }
	}
	@media (max-aspect-ratio: 1/1) {
		/* On a phone the arch fills the screen and the instruments gather in front of it. */
		main { --floor: 12.25rem; }
		.tanpura { height: 41%; left: calc(50% - 50cqw - 0.9rem); bottom: 17%; }
		.sitar { height: 41%; right: calc(50% - 50cqw - 0.4rem); bottom: 16%; }
		.folio, .over { top: 12%; }
		/* The drums stand in front of the painting here, so its pages turn behind them. */
		.tabla, .pakhawaj { z-index: 1; }
		.zoom .tag { top: auto; bottom: 0.5rem; right: auto; left: 50%; translate: -50% 0; }
		.pakhawaj { width: 8.5%; left: 41%; bottom: 18.5%; }
		.tabla { width: 7%; left: 52%; bottom: 18.5%; }
		.flute { width: 16%; left: 42%; bottom: 14.5%; }
		.turn { top: 34%; width: 2.75rem; height: 2.75rem; }
		.prev { left: 0.5rem; }
		.next { right: 0.5rem; }
		.floor { grid-template: auto 1fr auto / 1fr; gap: 0; padding: 0.4rem 1.25rem max(1rem, env(safe-area-inset-bottom)); text-align: center; }
		.floor > div:first-child { height: auto; }
		h1 { font-size: 2.5rem; }
		h1 + p, .bloomed { display: none; }
		.tree { right: 1rem; }
		.floor .forward { justify-self: stretch; }
	}
</style>
