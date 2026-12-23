<script>
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { replaceState } from '$app/navigation';
	import { onMount } from 'svelte';
	import { RAGAS, ragaById, ragaForToday } from '$lib/ragas.js';
	import { media, sound, play, stop, loudness } from '$lib/sound.svelte.js';

	let raga = $state.raw(RAGAS[0]);
	let ready = $state(false);
	/** @type {HTMLElement} */
	let scene;

	const index = $derived(RAGAS.indexOf(raga));
	const before = $derived(RAGAS[(index + 5) % 6]);
	const after = $derived(RAGAS[(index + 1) % 6]);
	const band = $derived(sound.ensemble.length ? `${sound.ensemble[0]}, with ${sound.ensemble[1]} and ${sound.ensemble[2]}` : '');

	const quiet = ['tanpura', 'tabla', 'pakhawaj'];
	/** @type {{ id: 'sitar' | 'flute', label: string }[]} */
	const leads = [{ id: 'sitar', label: 'Sitar' }, { id: 'flute', label: 'Flute' }];

	onMount(() => {
		raga = ragaById(page.url.searchParams.get('raga')) ?? ragaForToday();
		ready = true;
		// The instruments that are sounding move with the recording.
		let frame = 0, level = 0;
		const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const tick = () => {
			level += ((sound.raga ? loudness() : 0) - level) * 0.35;
			scene.style.setProperty('--level', level.toFixed(3));
			frame = requestAnimationFrame(tick);
		};
		if (!still) tick();
		return () => { cancelAnimationFrame(frame); stop(); };
	});

	/** @param {typeof RAGAS[number]} r */
	function turnTo(r) {
		raga = r;
		replaceState(`?raga=${r.id}`, {});
		if (sound.raga) play(r.id);
	}

	/** @param {'sitar' | 'flute'} lead */
	function tap(lead) {
		if (sound.raga && sound.lead === lead) stop();
		else play(raga.id, lead);
	}
</script>

<svelte:head><title>{raga.name} | Rāgamālā</title></svelte:head>

<main bind:this={scene} class:playing={sound.raga}>
	<div class="view">
		<div class="stage">
			<img class="wall" src={media('img/baithak-bg.webp')} alt="" />
			{#if ready}
				{#key raga}
					<img class="folio" src={media(`img/${raga.id}-main.webp`)} alt="Painting of raga {raga.name}" />
				{/key}
			{/if}
			{#each quiet as id}
				<img class="instrument {id}" class:on={sound.ensemble.includes(id)} src={media(`img/instrument-${id}.webp`)} alt="" />
			{/each}
			{#each leads as { id, label }}
				<button class="instrument {id}" class:on={sound.ensemble.includes(id)} aria-pressed={sound.ensemble.includes(id)} onclick={() => tap(id)}>
					<img src={media(`img/instrument-${id}.webp`)} alt="" />
					<span>{label}</span>
				</button>
			{/each}
		</div>

		<button class="turn prev" onclick={() => turnTo(before)} aria-label="Previous raga, {before.name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" /></svg></button>
		<button class="turn next" onclick={() => turnTo(after)} aria-label="Next raga, {after.name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8" /></svg></button>

		<a class="home" href="{base}/">Rāgamālā</a>
	</div>

	<section class="floor" class:ready>
		<div>
			<h1>{raga.name}</h1>
			<p>{raga.description}</p>
		</div>
		<p class="status" aria-live="polite">
			{#if sound.failed}
				The recording didn’t load. Check your connection and tap the instrument again.
			{:else if sound.raga}
				<span>Playing {band}. <button class="quiet" onclick={stop}>Stop</button></span>
			{:else}
				Tap the sitar or the flute to hear {raga.name}.
			{/if}
		</p>
		<a class="forward" href="{base}/scan/?raga={raga.id}">Scan this painting</a>
	</section>
</main>

<style>
	main { display: grid; grid-template-rows: 1fr auto; height: 100dvh; min-height: 21rem; background: var(--stone); --level: 0; }
	.view { position: relative; overflow: hidden; container-type: size; background: #34411f; }

	/* The stage keeps the wall painting's proportions, so everything on it stays put.
	   Its lowest 13% is bare floor, which the caption panel replaces. */
	.stage { position: absolute; left: 50%; top: 100%; translate: -50% -87%; width: max(100cqw, 213cqh); aspect-ratio: 1920 / 1034; }
	.stage > * { position: absolute; }
	.wall { inset: 0; width: 100%; height: 100%; }
	.folio { left: 40%; top: 16.5%; width: 20%; box-shadow: 0 0.4vw 1.6vw rgb(20 25 10 / 0.55); animation: arrive 0.5s ease-out; }
	@keyframes arrive { from { opacity: 0; } }

	.instrument { transform-origin: 50% 90%; }
	img.instrument, .instrument img { transition: opacity 0.5s, filter 0.5s; }
	.playing img.instrument:not(.on), .playing button:not(.on) img { opacity: 0.45; filter: saturate(0.6); }
	.on { filter: drop-shadow(0 0 calc(6px + var(--level) * 34px) #ffe9a0); }
	button.instrument img { width: 100%; height: 100%; }

	.tanpura { height: 66%; left: 14.5%; bottom: 18.5%; rotate: -13deg; }
	.sitar { height: 62%; right: 16%; bottom: 17%; rotate: 10deg; }
	.pakhawaj { width: 15%; left: 27.5%; bottom: 17%; }
	.tabla { width: 13%; left: 58.5%; bottom: 17.5%; }
	.flute { width: 19%; left: 40.5%; bottom: 19%; }
	.flute img { rotate: -7deg; }

	.sitar.on { rotate: calc(10deg + var(--level) * 1.6deg); }
	.flute.on { translate: 0 calc(var(--level) * -10px); }
	.tabla.on, .pakhawaj.on { scale: calc(1 + var(--level) * 0.05); }

	/* Only the two instruments you can play carry a label. */
	.instrument span {
		position: absolute; left: 50%; bottom: 0; translate: -50% 0;
		padding: 0.2em 0.8em; background: var(--haldi); border: 2px solid var(--sindoor); color: var(--ink);
		font-size: 1.1875rem; line-height: 1.3; white-space: nowrap; transition: background 0.15s;
	}
	.sitar span { rotate: -10deg; }
	.flute span { bottom: auto; top: 80%; }
	.instrument:not(.on):hover span { background: var(--milk); }
	.instrument:focus-visible { outline: 0; box-shadow: none; }
	.instrument:focus-visible span { outline: 3px solid var(--ink); outline-offset: 2px; }
	.on span { background: var(--ink); color: var(--milk); }

	.turn {
		position: absolute; top: 42%; width: 3.25rem; height: 3.25rem; border-radius: 50%;
		background: var(--milk); border: 2px solid var(--sindoor); display: grid; place-items: center;
	}
	.turn:hover { background: var(--haldi); }
	.turn svg { width: 1.5rem; fill: none; stroke: currentColor; stroke-width: 2.5; stroke-linecap: round; stroke-linejoin: round; }
	.prev { left: calc(50% - max(13cqw, 28cqh) - 3.25rem); }
	.next { right: calc(50% - max(13cqw, 28cqh) - 3.25rem); }

	.home { position: absolute; top: 1rem; left: 1rem; padding: 0.3em 0.8em 0.2em; background: var(--haldi); border: 2px solid var(--sindoor); font-family: var(--display); font-size: 1.375rem; line-height: 1.3; text-decoration: none; }
	.home:hover { background: var(--milk); }

	.floor {
		padding: 0.9rem clamp(1.25rem, 3vw, 3rem) 1.1rem;
		display: grid; grid-template-columns: 1fr 1fr 1fr; align-items: center; gap: 2rem;
		background: var(--stone); border-top: 3px solid var(--sindoor); opacity: 0;
	}
	.floor.ready { opacity: 1; }
	h1 { font-size: clamp(2.25rem, 3.4vw, 3.25rem); margin-bottom: 0.2em; }
	.status { text-align: center; min-height: 2.4em; display: grid; place-content: center; }
	.floor .forward { justify-self: end; }

	@media (max-aspect-ratio: 1/1) {
		/* On a phone the arch fills the screen and the instruments gather in front of it. */
		.tanpura { height: 41%; left: calc(50% - 50cqw - 0.9rem); bottom: 17%; }
		.sitar { height: 41%; right: calc(50% - 50cqw - 0.4rem); bottom: 16%; }
		.pakhawaj { width: 9%; left: 41%; bottom: 20.5%; }
		.tabla { width: 7.5%; left: 51.5%; bottom: 20.5%; }
		.flute { width: 13%; left: 43.5%; bottom: 19%; }
		.instrument span { font-size: 1.0625rem; }
		.sitar span { left: 30%; bottom: 3%; }
		.pakhawaj, .tabla { margin-bottom: 0.4rem; }
		.turn { top: 34%; width: 2.75rem; height: 2.75rem; }
		.prev { left: 0.5rem; }
		.next { right: 0.5rem; }
		.floor { grid-template-columns: 1fr; gap: 0.5rem; padding: 0.6rem 1.25rem max(1rem, env(safe-area-inset-bottom)); text-align: center; }
		.floor .forward { justify-self: stretch; margin-top: 0.3rem; }
	}
	@media (max-aspect-ratio: 1/1) and (max-height: 780px) {
		.floor h1 + p { display: none; }
	}
</style>
