<script>
	import { base } from '$app/paths';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	import { RAGAS, ragaById, ragaForToday } from '$lib/ragas.js';
	import { media, play, prepare, stop } from '$lib/sound.svelte.js';
	import QR from '$lib/QR.svelte';

	let raga = $state.raw(RAGAS[0]);
	let ready = $state(false);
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
		return close;
	});

	async function open() {
		problem = '';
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

<svelte:head><title>Scan {raga.name} | Rāgamālā</title></svelte:head>

<main class:ready class:phone>
	<img class="folio" src={ready ? media(`img/${raga.id}-main.webp`) : undefined} alt="Painting of raga {raga.name}" />

	<section>
		<h1>See {raga.name} move</h1>
		{#if phone}
			<p>Point this phone at the painting of {raga.name} on another screen or in print. It comes to life and the raga plays.</p>
			<button class="forward" onclick={open}>Open the camera</button>
		{:else}
			<ol>
				<li>Scan this code with your phone and tap “Open the camera”.</li>
				<li>Point the phone at the painting on this screen.</li>
			</ol>
			{#if link}<QR text={link} size={210} />{/if}
		{/if}
		{#if problem}<p class="problem" role="alert">{problem}</p>{/if}
		<p class="others">
			<a class="quiet" href="{base}/room/?raga={raga.id}">Back to the music room</a>
			{#if !phone}<button class="quiet" onclick={open}>Use this computer’s camera</button>{/if}
		</p>
	</section>
</main>

<div class="lens" class:open={mode !== 'off'}>
	<div class="camera" bind:this={camera}></div>
	{#if mode !== 'off'}
		<p aria-live="polite">
			{#if mode === 'loading'}Opening the camera…
			{:else if mode === 'looking'}Fit the whole painting in view
			{:else}{found.name}{/if}
		</p>
		<button onclick={close}>Close camera</button>
	{/if}
</div>

<style>
	main {
		min-height: 100dvh; display: grid; grid-template-columns: auto minmax(0, 27rem); justify-content: center; align-items: center;
		gap: clamp(2rem, 7vw, 7rem); padding: 3dvh clamp(1.25rem, 4vw, 4rem); opacity: 0;
	}
	main.ready { opacity: 1; }
	.folio { height: 94dvh; aspect-ratio: 1066 / 1600; }
	section { display: grid; gap: 1.5rem; justify-items: start; }
	h1 { font-size: clamp(2.75rem, 5vw, 4.5rem); }
	section > p, ol { font-size: 1.25rem; }
	ol { padding-left: 1.3em; display: grid; gap: 0.6rem; }
	.problem { padding: 0.8rem 1rem; background: var(--milk); border-left: 4px solid var(--sindoor); }
	.others { display: flex; flex-wrap: wrap; gap: 0.25rem 1.75rem; font-size: 1.125rem; }

	.lens { position: fixed; inset: 0; background: #000; color: var(--milk); visibility: hidden; }
	.lens.open { visibility: visible; }
	.camera { position: absolute; inset: 0; overflow: hidden; }
	.lens p { position: absolute; left: 50%; bottom: max(2rem, env(safe-area-inset-bottom)); translate: -50% 0; padding: 0.5em 1.2em 0.4em; background: var(--haldi); border: 3px solid var(--sindoor); color: var(--ink); font-size: 1.375rem; white-space: nowrap; }
	.lens button { position: absolute; top: max(1rem, env(safe-area-inset-top)); left: 1rem; padding: 0.5em 1em; background: var(--milk); color: var(--ink); border-radius: 4px; }

	@media (max-width: 760px), (max-aspect-ratio: 1/1) {
		main { grid-template-columns: 1fr; justify-items: center; align-content: start; gap: 1.5rem; padding: 1.25rem 1.25rem 2rem; }
		.folio { height: 52dvh; }
		section { justify-items: center; text-align: center; gap: 1.1rem; }
		.forward { width: 100%; }
		ol { text-align: left; }
	}
</style>
