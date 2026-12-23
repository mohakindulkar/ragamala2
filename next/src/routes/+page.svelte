<script>
	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import { RAGAS, ragaForToday } from '$lib/ragas.js';
	import { media, sound, playSeason, stop, stopSeason } from '$lib/sound.svelte.js';
	import Wheel from '$lib/Wheel.svelte';
	import Weather from '$lib/Weather.svelte';
	import Stop from '$lib/Stop.svelte';
	import { t } from '$lib/tongue.svelte.js';

	let index = $state(0);
	let ready = $state(false);
	let diving = $state(false);
	const now = $derived(RAGAS[index]);
	const href = $derived(`${base}/room/?raga=${now.id}`);

	onMount(() => {
		stop();
		index = RAGAS.indexOf(ragaForToday());
		ready = true;
		new Image().src = media('img/baithak-bg.webp'); // so the room is there when we arrive
		return stopSeason;
	});

	/** @param {number} i */
	function turn(i) {
		index = i;
		playSeason(RAGAS[i].season);
	}

	/** Fly through the middle of the wheel, as the original site does. @param {MouseEvent} e */
	function enter(e) {
		if (e.ctrlKey || e.metaKey || e.shiftKey || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		e.preventDefault();
		if (diving) return;
		diving = true;
		setTimeout(() => goto(href), 700);
	}
</script>

<svelte:head><title>{t('Rāgamālā')}</title></svelte:head>

<!-- Laid out like the folios themselves: inscription band, painting, painted border. -->
<main class:ready class:diving style:border-image-source="url({media('img/border.webp')})">
	<header>
		<h1>{t('Rāgamālā')}</h1>
		<p>{t('Every season has its raga. {season}, {english}, belongs to {raga}. Turn the wheel to change the season.', { season: now.season, english: now.english, raga: now.name })}</p>
	</header>

	<div class="painting">
		{#if ready}
			{#key index}
				<div class="season" in:fade={{ duration: 900 }} out:fade={{ duration: 900, delay: 200 }}>
					<img src={media(`img/${now.image}.webp`)} alt="{t(now.season)}, {t(now.english)}" style:--focus={now.focus} />
				</div>
			{/key}
			<Weather season={now.season} />
			<div class="turntable"><Wheel {index} onturn={turn} {href} onenter={enter} /></div>
		{/if}
		{#if sound.season}<div class="hush"><Stop label={t('Stop sound')} onclick={stopSeason} /></div>{/if}
	</div>
</main>

<style>
	main {
		height: 100dvh; min-height: 21rem; overflow: clip;
		display: grid; grid-template-rows: auto 1fr;
		background: var(--haldi);
		/* The creeper from the edge of the music room's carpet, with a lotus in each corner. */
		border: var(--frame) solid var(--sindoor); border-image-slice: 120; border-image-repeat: round;
	}
	header {
		display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 0 clamp(1.25rem, 3.5vw, 3.5rem);
		padding: clamp(0.6rem, 1.8vh, 1.3rem) 4.5rem clamp(0.6rem, 1.8vh, 1.3rem) clamp(1rem, 2.5vw, 2.5rem);
	}
	h1 { font-size: clamp(3rem, 6vw, 5.75rem); line-height: 1; padding-top: 0.12em; }
	header p { font-size: clamp(1.0625rem, 1.6vw, 1.5rem); max-width: 34em; min-height: 2.9em; align-content: center; opacity: 0; }
	.ready header p { opacity: 1; }

	.painting { position: relative; min-height: 0; border-top: 3px solid var(--ink); background: #4b5a4a; overflow: clip; container-type: size; }
	.season { position: absolute; inset: 0; }
	.season img { width: 100%; height: 100%; object-fit: cover; object-position: var(--focus) 35%; animation: drift 26s ease-in-out infinite alternate; }
	@keyframes drift { from { transform: scale(1.02); } to { transform: scale(1.1) translateX(1.5%); } }

	.turntable { position: absolute; width: min(92cqh, 46cqw); right: 3cqw; top: 50%; translate: 0 -50%; animation: roll-in 1.5s cubic-bezier(0.2, 0.9, 0.3, 1) backwards; }
	@keyframes roll-in { from { transform: translateX(70cqw) rotate(200deg); } }
	.hush { position: absolute; left: 1rem; bottom: 1rem; }

	.diving .turntable { transform: scale(9); opacity: 0; transition: transform 0.75s cubic-bezier(0.7, 0, 0.6, 1), opacity 0.25s 0.5s; }
	.diving .painting { background: var(--ink); }
	.diving .season, .diving header { opacity: 0; transition: opacity 0.6s; }

	@media (orientation: portrait) {
		header { grid-template-columns: 1fr; gap: 0.25rem; padding-right: 1rem; }
		.season img { height: 62%; }
		.painting { background: #2c3626; }
		.turntable { width: min(94cqw, 66cqh); right: auto; left: 50%; top: auto; bottom: 0.5rem; translate: -50% 0; }
		.hush { bottom: auto; left: auto; right: 0.75rem; top: 0.75rem; }
	}
</style>
