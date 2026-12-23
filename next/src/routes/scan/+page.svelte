<script>
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { RAGAS, ragaById, ragaForToday } from '$lib/ragas.js';
	import { media, play, prepare, stop } from '$lib/sound.svelte.js';
	import QR from '$lib/QR.svelte';
	import { t } from '$lib/tongue.svelte.js';

	let raga = $state.raw(RAGAS[0]);
	let ready = $state(false);
	let demo = $state(false);
	let phone = $state(false);
	let link = $state('');
	let mode = $state(/** @type {'off' | 'loading' | 'looking' | 'found'} */ ('off'));
	let found = $state.raw(RAGAS[0]);
	let problem = $state('');
	/** @type {HTMLDivElement} */
	let camera;
	/** @type {any} */
	let lens = null;
	/** @type {HTMLVideoElement[]} */
	let videos = [];

	onMount(() => {
		raga = ragaById(page.url.searchParams.get('raga')) ?? ragaForToday();
		phone = matchMedia('(pointer: coarse)').matches;
		link = `${location.origin}${base}/scan/?raga=${raga.id}`;
		ready = true;
		demo = !matchMedia('(prefers-reduced-motion: reduce)').matches;
		return close;
	});

	async function open() {
		problem = '';
		demo = false;
		mode = 'loading';
		prepare(raga.id);
		try {
			if (!navigator.mediaDevices?.getUserMedia) throw new Error('unsupported');
			const [{ MindARThree }, THREE] = await Promise.all([import('mind-ar/dist/mindar-image-three.prod.js'), import('three')]);
			if (mode !== 'loading') return;
			lens = new MindARThree({
				container: camera,
				imageTargetSrc: media('ar/gallery.mind'),
				uiLoading: 'no', uiScanning: 'no', uiError: 'no',
				filterMinCF: 0.0001, filterBeta: 0.001, warmupTolerance: 6, missTolerance: 12
			});
			// Same order as scripts/compile-targets.mjs
			RAGAS.forEach((r, i) => {
				const video = Object.assign(document.createElement('video'), {
					src: media(`video/${r.id}-main.mp4`), muted: true, loop: true, playsInline: true, preload: r === raga ? 'auto' : 'none'
				});
				videos.push(video);
				const map = new THREE.VideoTexture(video);
				map.colorSpace = THREE.SRGBColorSpace;
				const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.5), new THREE.MeshBasicMaterial({ map }));
				plane.visible = false;
				video.addEventListener('playing', () => (plane.visible = true));
				const anchor = lens.addAnchor(i);
				anchor.group.add(plane);
				anchor.onTargetFound = () => {
					video.play().catch(() => {});
					found = r;
					mode = 'found';
					play(r.id, 'sitar');
				};
				anchor.onTargetLost = () => {
					video.pause();
					if (found !== r || mode !== 'found') return;
					mode = 'looking';
					stop();
				};
			});
			const mine = lens;
			await mine.start();
			if (lens !== mine) return;
			mine.renderer.setAnimationLoop(() => mine.renderer.render(mine.scene, mine.camera));
			mode = 'looking';
		} catch (e) {
			console.error(e);
			close();
			problem = 'The camera didn’t open. Allow camera access for this site in your browser settings, then try again.';
		}
	}

	function close() {
		try {
			lens?.renderer.setAnimationLoop(null);
			lens?.stop();
		} catch {
			// the camera never started, so there is nothing to stop
		}
		videos.forEach((v) => v.pause());
		videos = [];
		lens = null;
		camera?.replaceChildren();
		stop();
		mode = 'off';
	}
</script>

<svelte:head><title>{t('See {raga} move', { raga: raga.name })} | {t('Rāgamālā')}</title></svelte:head>

<main class:ready class:phone>
	<div class="folio">
		{#if ready}
			<img src={media(`img/${raga.id}-main.webp`)} alt={t('Painting of raga {raga}', { raga: raga.name })} />
			{#if demo}
				<!-- Shows what scanning does, once. It then leaves so the painting is clean for a real camera. -->
				<div class="demo" aria-hidden="true" onanimationend={(e) => { if (e.target === e.currentTarget) demo = false; }}>
					<video src={media(`video/${raga.id}-main.mp4`)} muted loop playsinline autoplay></video>
					<i></i>
				</div>
			{/if}
		{/if}
	</div>

	<section>
		<h1>{t('See {raga} move', { raga: raga.name })}</h1>
		{#if phone}
			<p>{t('Point this phone at the painting of {raga} on another screen or in print. It comes to life and the raga plays.', { raga: raga.name })}</p>
			<button class="forward" onclick={open}>{t('Open the camera')}</button>
		{:else}
			<ol>
				<li>{t('Scan this code with your phone and tap “Open the camera”.')}</li>
				<li>{t('Point the phone at the painting on this screen.')}</li>
			</ol>
			{#if link}<QR text={link} size={210} />{/if}
		{/if}
		{#if problem}<p class="problem" role="alert">{t(problem)}</p>{/if}
		<p class="others">
			<a class="quiet" href="{base}/room/?raga={raga.id}">{t('Back to the music room')}</a>
			{#if !phone}<button class="quiet" onclick={open}>{t('Use this computer’s camera')}</button>{/if}
		</p>
	</section>
</main>

<div class="lens" class:open={mode !== 'off'}>
	<div class="camera" bind:this={camera}></div>
	{#if mode !== 'off'}
		<p aria-live="polite">
			{#if mode === 'loading'}{t('Opening the camera…')}
			{:else if mode === 'looking'}{t('Fit the whole painting in view')}
			{:else}{t(found.name)}{/if}
		</p>
		<button onclick={close}>{t('Close camera')}</button>
	{/if}
</div>

<style>
	main {
		min-height: 100dvh; display: grid; grid-template-columns: auto minmax(0, 27rem); justify-content: center; align-items: center;
		gap: clamp(2rem, 7vw, 7rem); padding: 3dvh clamp(1.25rem, 4vw, 4rem); overflow-x: clip; opacity: 0;
	}
	main.ready { opacity: 1; }
	.folio { position: relative; height: 94dvh; aspect-ratio: 1066 / 1600; view-transition-name: folio; }
	.folio img, .folio video { position: absolute; inset: 0; width: 100%; height: 100%; }

	/* A phone passes over the painting; inside its screen the painting is alive. */
	.demo { position: absolute; inset: 0; animation: pass 9s 0.9s ease-in-out both; }
	.demo video { object-fit: fill; clip-path: inset(var(--y) calc(56% - var(--x)) calc(46% - var(--y)) var(--x) round 1.6rem); }
	.demo i { position: absolute; left: var(--x); top: var(--y); width: 44%; height: 54%; border: 0.55rem solid var(--ink); border-radius: 1.6rem; box-shadow: 0 1rem 2.5rem rgb(20 10 0 / 0.5), inset 0 0 0 1px #0006; }
	@property --x { syntax: '<percentage>'; inherits: true; initial-value: 28%; }
	@property --y { syntax: '<percentage>'; inherits: true; initial-value: 30%; }
	@keyframes pass {
		0% { --x: 110%; --y: 60%; opacity: 0; }
		12% { --x: 50%; --y: 40%; opacity: 1; }
		40% { --x: 5%; --y: 34%; }
		65% { --x: 30%; --y: 20%; }
		85% { --x: 48%; --y: 42%; opacity: 1; }
		100% { --x: 110%; --y: 70%; opacity: 0; }
	}
	section { display: grid; gap: 1.5rem; justify-items: start; }
	h1 { font-size: clamp(2.75rem, 5vw, 4.5rem); overflow-wrap: anywhere; }
	:global(html:is([lang='ta'], [lang='fr'], [lang='es'])) h1 { font-size: clamp(2.25rem, 4vw, 3.5rem); }
	section > p, ol { font-size: 1.25rem; }
	ol { padding-left: 1.3em; display: grid; gap: 0.6rem; }
	.problem { padding: 0.8rem 1rem; background: var(--milk); border-left: 4px solid var(--sindoor); }
	.others { display: flex; flex-wrap: wrap; gap: 0.25rem 1.75rem; font-size: 1.125rem; }

	.lens { position: fixed; inset: 0; z-index: 2; background: #000; color: var(--milk); visibility: hidden; }
	.lens.open { visibility: visible; }
	.camera { position: absolute; inset: 0; overflow: hidden; }
	.lens p { position: absolute; left: 50%; bottom: max(2rem, env(safe-area-inset-bottom)); translate: -50% 0; padding: 0.5em 1.2em 0.4em; background: var(--haldi); border: 3px solid var(--sindoor); color: var(--ink); font-size: 1.375rem; white-space: nowrap; }
	.lens button { position: absolute; top: max(1rem, env(safe-area-inset-top)); left: 1rem; padding: 0.5em 1em; background: var(--milk); color: var(--ink); border-radius: 4px; }

	@media (max-width: 760px), (max-aspect-ratio: 1/1) {
		main { grid-template-columns: minmax(0, 1fr); justify-items: center; align-content: start; gap: 1.5rem; padding: 1.25rem 1.25rem 2rem; }
		.folio { height: 52dvh; }
		section { justify-items: center; text-align: center; gap: 1.1rem; }
		.forward { width: 100%; }
		ol { text-align: left; }
	}
</style>
