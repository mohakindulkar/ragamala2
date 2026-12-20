<script>
	import { base } from '$app/paths';
	import { onMount } from 'svelte';
	import { RAGAS, ragaById } from '$lib/data/ragas.js';
	import { ensureAudio } from '$lib/audio/engine.js';
	import { playRecording, stopAll, media } from '$lib/audio/player.svelte.js';
	import { theme } from '$lib/theme.svelte.js';
	import Folio from '$lib/components/Folio.svelte';
	import QR from '$lib/components/QR.svelte';

	// Must match the order used by scripts/compile-targets.mjs
	const ORDER = ['hindol', 'dipak', 'megh', 'sri', 'malkauns', 'bhairav', 'todi'];

	let status = $state(/** @type {'idle'|'loading'|'scanning'|'found'|'error'} */ ('idle'));
	let errorMsg = $state('');
	let found = $state(/** @type {any} */ (null));
	let display = $state(/** @type {any} */ (null));
	let focusId = $state('');
	let origin = $state('');
	/** @type {HTMLDivElement} */
	let container;
	/** @type {any} */
	let mindar = null;
	const videos = [];

	onMount(() => {
		theme.raga = null;
		origin = location.origin;
		focusId = new URLSearchParams(location.search).get('focus') || '';
		return () => stop();
	});

	async function start() {
		ensureAudio();
		status = 'loading';
		try {
			if (!navigator.mediaDevices?.getUserMedia) throw new Error('This browser cannot open the camera. Use a recent mobile browser over https.');
			const [{ MindARThree }, THREE] = await Promise.all([
				import('mind-ar/dist/mindar-image-three.prod.js'),
				import('three')
			]);
			mindar = new MindARThree({
				container,
				imageTargetSrc: media('ar/gallery.mind'),
				maxTrack: 1,
				uiLoading: 'no',
				uiScanning: 'no',
				uiError: 'no',
				filterMinCF: 0.0001,
				filterBeta: 0.001,
				warmupTolerance: 6,
				missTolerance: 12
			});
			const { renderer, scene, camera } = mindar;
			ORDER.forEach((id, i) => {
				const r = ragaById(id);
				const v = document.createElement('video');
				v.src = media(`video/${r.painting}.mp4`);
				v.muted = true; v.loop = true; v.playsInline = true; v.crossOrigin = 'anonymous'; v.preload = 'auto';
				v.setAttribute('playsinline', '');
				videos[i] = v;
				const tex = new THREE.VideoTexture(v);
				tex.colorSpace = THREE.SRGBColorSpace;
				const landscape = id === 'todi';
				const geo = new THREE.PlaneGeometry(landscape ? 1.7 : 1, landscape ? 0.956 : 1.5);
				const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0 });
				const plane = new THREE.Mesh(geo, mat);
				const anchor = mindar.addAnchor(i);
				anchor.group.add(plane);
				anchor.onTargetFound = () => {
					v.play().catch(() => {});
					fadeTo(mat, 1);
					found = r;
					status = 'found';
					playRecording(r.id);
				};
				anchor.onTargetLost = () => {
					fadeTo(mat, 0);
					v.pause();
					if (found?.id === r.id) { found = null; status = 'scanning'; }
				};
			});
			await mindar.start();
			renderer.setAnimationLoop(() => renderer.render(scene, camera));
			status = 'scanning';
		} catch (e) {
			console.error(e);
			errorMsg = e?.message || String(e);
			status = 'error';
		}
	}

	function fadeTo(mat, target) {
		const step = () => {
			mat.opacity += (target - mat.opacity) * 0.15;
			if (Math.abs(target - mat.opacity) > 0.01) requestAnimationFrame(step);
			else mat.opacity = target;
		};
		step();
	}

	function stop() {
		try {
			mindar?.renderer?.setAnimationLoop(null);
			mindar?.stop();
		} catch {}
		videos.forEach((v) => v?.pause());
		mindar = null;
		stopAll();
		if (status !== 'idle') status = 'idle';
		found = null;
	}
	const focus = $derived(focusId ? ragaById(focusId) : null);
</script>

<svelte:head><title>Museum Lens — Rāgamālā</title></svelte:head>

<div class="lens" class:live={status === 'scanning' || status === 'found' || status === 'loading'}>
	<div class="camera" bind:this={container}></div>

	{#if status === 'idle' || status === 'error'}
		<section class="wrap intro">
			<div class="copy">
				<p class="eyebrow">Museum Lens · <span class="deva">दृष्टि</span></p>
				<h1>Make the paintings move</h1>
				<p>
					Open the camera and point it at one of the seven folios. It can be on another screen, a print, or this page on a friend's laptop. The lens recognises the painting, lays the moving scene over it, and plays the raga.
				</p>
				{#if focus}<p class="hint">You came from <strong>{focus.name}</strong>. Use “Show a painting to scan” on a second screen if you need a target.</p>{/if}
				<div class="actions">
					<button class="btn solid" onclick={start}>Open the camera</button>
					<a class="btn" href="#targets">Show a painting to scan</a>
				</div>
				{#if status === 'error'}
					<p class="err" role="alert">Couldn't start the lens: {errorMsg}<br /><span class="muted">The camera needs https and your permission. If you're on a desktop, scan the code with your phone instead.</span></p>
				{/if}
				<p class="muted small">The camera feed stays on your device: recognition runs in your browser and nothing is uploaded.</p>
			</div>
			{#if origin}
				<div class="qrbox">
					<QR text={`${origin}${base}/lens/`} size={170} />
					<span class="muted small">Open on your phone</span>
				</div>
			{/if}
		</section>

		<section class="wrap targets" id="targets">
			<p class="eyebrow">Targets</p>
			<h2>Choose a painting to scan</h2>
			<p class="muted">Tap a painting to show it full screen, then point your phone's lens at it.</p>
			<div class="grid">
				{#each ORDER as id}
					{@const r = ragaById(id)}
					<button class="t" onclick={() => (display = r)} aria-label="Show {r.name} full screen">
						<Folio raga={r} thumb transition={false} />
						<span>{r.name}</span>
					</button>
				{/each}
			</div>
		</section>
	{/if}

	{#if status === 'loading' || status === 'scanning' || status === 'found'}
		<div class="hud">
			<button class="btn close" onclick={stop}>✕ Close lens</button>
			<div class="reticle" class:locked={status === 'found'} aria-hidden="true"><i></i><i></i><i></i><i></i></div>
			<div class="readout" aria-live="polite">
				{#if status === 'loading'}
					<p>Waking the lens…</p>
				{:else if status === 'scanning'}
					<p>Looking for a painting{focus ? ` (try ${focus.name})` : ''}…</p>
				{:else if found}
					<p class="eyebrow">Found</p>
					<p class="fname">{found.name} <span class="deva">{found.deva}</span></p>
					<p class="small">{found.epithet}</p>
					<a class="btn solid" href="{base}/raga/{found.id}/">Open the folio</a>
				{/if}
			</div>
		</div>
	{/if}
</div>

{#if display}
	<div class="display" role="dialog" aria-modal="true" aria-label="{display.name} painting">
		<img src={media(`img/${display.painting}.webp`)} alt={display.caption} />
		<button class="btn close-d" onclick={() => (display = null)}>✕ Close</button>
		<p class="dname">{display.name}</p>
	</div>
{/if}

<style>
	.camera { position: fixed; inset: 0; z-index: 70; display: none; background: #000; }
	.lens.live .camera { display: block; }
	.camera :global(video) { object-fit: cover; }
	.intro { display: grid; grid-template-columns: 1fr auto; gap: 3rem; align-items: center; padding: clamp(2rem, 5vw, 4rem) 0 2rem; }
	h1 { font-size: var(--step-4); margin: 0.3rem 0 1rem; }
	.copy p { max-width: 38em; }
	.actions { display: flex; gap: 0.75rem; flex-wrap: wrap; margin: 1.5rem 0; }
	.hint { border-left: 3px solid var(--haldi); padding-left: 0.8rem; }
	.err { color: var(--vermilion); }
	.small { font-size: 0.82rem; }
	.qrbox { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; }
	.targets { padding: 2rem 0 3rem; border-top: 1px solid var(--line); }
	.targets h2 { font-size: var(--step-2); margin: 0.3rem 0 0.4rem; }
	.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 1rem; margin-top: 1.5rem; }
	.t { border: 0; background: none; padding: 0; cursor: pointer; display: flex; flex-direction: column; gap: 0.5rem; font-family: var(--display); font-size: 1.1rem; transition: transform 0.3s var(--ease); }
	.t:hover { transform: translateY(-4px); }

	.hud { position: fixed; inset: 0; z-index: 75; pointer-events: none; display: flex; flex-direction: column; justify-content: space-between; padding: 1rem; padding-bottom: calc(var(--bar-h) + 30px); }
	.hud > * { pointer-events: auto; }
	.close { align-self: flex-start; background: rgb(0 0 0 / 0.5); color: #fff; border-color: rgb(255 255 255 / 0.6); }
	.reticle { position: absolute; left: 50%; top: 45%; width: min(60vw, 300px); aspect-ratio: 2 / 3; transform: translate(-50%, -50%); pointer-events: none; transition: 0.4s var(--ease); }
	.reticle i { position: absolute; width: 34px; height: 34px; border: 3px solid var(--haldi); }
	.reticle i:nth-child(1) { top: 0; left: 0; border-right: 0; border-bottom: 0; }
	.reticle i:nth-child(2) { top: 0; right: 0; border-left: 0; border-bottom: 0; }
	.reticle i:nth-child(3) { bottom: 0; left: 0; border-right: 0; border-top: 0; }
	.reticle i:nth-child(4) { bottom: 0; right: 0; border-left: 0; border-top: 0; }
	.reticle:not(.locked) { animation: breathe 2.4s ease-in-out infinite; }
	.reticle.locked { opacity: 0; transform: translate(-50%, -50%) scale(1.3); }
	@keyframes breathe { 50% { transform: translate(-50%, -50%) scale(0.94); } }
	.readout { align-self: center; text-align: center; background: rgb(20 14 8 / 0.72); color: #fbf3e2; backdrop-filter: blur(10px); border-radius: 14px; padding: 0.9rem 1.4rem; max-width: 90vw; }
	.readout p { margin: 0; }
	.readout .eyebrow { color: var(--haldi); }
	.fname { font-family: var(--display); font-size: 2rem; line-height: 1.1; }
	.fname .deva { font-family: 'Tiro Devanagari Hindi'; color: var(--haldi); font-size: 0.7em; }
	.readout .btn { margin-top: 0.6rem; }

	.display { position: fixed; inset: 0; z-index: 90; background: #0c0a08; display: grid; place-items: center; padding: 2vh; }
	.display img { max-height: 92vh; max-width: 96vw; object-fit: contain; }
	.close-d { position: absolute; top: 1rem; right: 1rem; color: #fff; border-color: rgb(255 255 255 / 0.6); }
	.dname { position: absolute; bottom: 1rem; left: 1.2rem; color: #fbf3e2; font-family: var(--display); font-size: 1.4rem; margin: 0; }
	@media (max-width: 760px) { .intro { grid-template-columns: 1fr; } .qrbox { display: none; } }
</style>
