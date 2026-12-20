<script>
	import { base } from '$app/paths';
	import { onMount } from 'svelte';
	import { player, togglePause, toggleDrone, setPercussion, stopAll, media } from '$lib/audio/player.svelte.js';
	import { getAnalyser } from '$lib/audio/engine.js';
	import { ragaById } from '$lib/data/ragas.js';

	/** @type {HTMLCanvasElement} */
	let canvas;
	const raga = $derived(player.current ? ragaById(player.current.ragaId) : null);
	const live = $derived(player.playing || player.drone || player.percussion);

	onMount(() => {
		const c = canvas.getContext('2d');
		const dpr = Math.min(2, window.devicePixelRatio || 1);
		const S = 52;
		canvas.width = S * dpr; canvas.height = S * dpr;
		c.scale(dpr, dpr);
		let raf, rot = 0;
		const data = new Uint8Array(128);
		const draw = () => {
			raf = requestAnimationFrame(draw);
			const a = getAnalyser();
			if (a) a.getByteFrequencyData(data); else data.fill(0);
			const styles = getComputedStyle(document.documentElement);
			const accent = styles.getPropertyValue('--accent').trim() || '#c0442b';
			const ink = styles.getPropertyValue('--ink').trim() || '#222';
			c.clearRect(0, 0, S, S);
			c.save();
			c.translate(S / 2, S / 2);
			rot += 0.002 + (data[4] / 255) * 0.01;
			c.rotate(rot);
			const petals = 16;
			for (let i = 0; i < petals; i++) {
				const v = data[3 + i * 3] / 255;
				const r = 9 + v * 15;
				c.rotate((Math.PI * 2) / petals);
				c.beginPath();
				c.moveTo(0, 6);
				c.quadraticCurveTo(4, r * 0.6, 0, r);
				c.quadraticCurveTo(-4, r * 0.6, 0, 6);
				c.fillStyle = i % 2 ? accent : ink;
				c.globalAlpha = 0.35 + v * 0.65;
				c.fill();
			}
			c.globalAlpha = 1;
			c.beginPath(); c.arc(0, 0, 4.5, 0, Math.PI * 2); c.fillStyle = accent; c.fill();
			c.restore();
		};
		draw();
		return () => cancelAnimationFrame(raf);
	});
</script>

<aside class="bar" class:live aria-label="Now sounding">
	<div class="inner">
		<canvas bind:this={canvas} class="viz" aria-hidden="true"></canvas>
		<div class="what">
			{#if player.current}
				<a class="title" href="{base}/raga/{player.current.ragaId}/">{player.current.title}</a>
				<span class="sub">{player.current.subtitle}{player.drone ? ' · tanpura' : ''}{player.percussion ? ` · ${player.percussion}` : ''}</span>
			{:else if player.drone || player.percussion}
				<span class="title">The baithak is open</span>
				<span class="sub">{player.drone ? 'tanpura' : ''}{player.drone && player.percussion ? ' · ' : ''}{player.percussion ?? ''}</span>
			{:else}
				<span class="title">Silence, before the first note</span>
				<span class="sub">Press play on any painting to hear its raga</span>
			{/if}
		</div>
		<div class="ctrls">
			<button class="round main" onclick={togglePause} disabled={!player.current} aria-label={player.playing ? 'Pause' : 'Play'}>
				{#if player.playing}
					<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
				{:else}
					<svg viewBox="0 0 24 24"><path d="M8 5.5v13a.6.6 0 0 0 .9.5l10.2-6.5a.6.6 0 0 0 0-1L8.9 5a.6.6 0 0 0-.9.5z" /></svg>
				{/if}
			</button>
			<button class="chip" aria-pressed={player.drone} onclick={() => toggleDrone()} title="Tanpura drone">
				<span class="deva">तानपूरा</span><span class="lbl">Drone</span>
			</button>
			<button class="chip" aria-pressed={!!player.percussion} onclick={() => setPercussion(player.percussion ? null : 'tabla')} title="Tabla theka">
				<span class="deva">तबला</span><span class="lbl">Tabla</span>
			</button>
			<button class="round ghost" onclick={() => { stopAll(); toggleDrone(false); setPercussion(null); }} aria-label="Stop everything">
				<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" rx="1.5" /></svg>
			</button>
		</div>
	</div>
	{#if raga}
		<img class="thumb" src={media(`thumb/${raga.painting}.webp`)} alt="" />
	{/if}
</aside>

<style>
	.bar {
		position: fixed;
		left: 50%;
		bottom: calc(10px + env(safe-area-inset-bottom));
		transform: translateX(-50%);
		z-index: 60;
		width: min(760px, calc(100% - 20px));
		height: var(--bar-h);
		border-radius: 999px;
		background: color-mix(in oklab, var(--paper) 88%, transparent);
		backdrop-filter: blur(14px) saturate(1.3);
		-webkit-backdrop-filter: blur(14px) saturate(1.3);
		border: 1px solid var(--line);
		box-shadow: 0 12px 40px -16px rgb(0 0 0 / 0.35), 0 0 0 4px color-mix(in oklab, var(--paper) 40%, transparent);
		overflow: hidden;
		view-transition-name: nowbar;
	}
	.bar.live { border-color: color-mix(in oklab, var(--accent) 50%, transparent); }
	.inner { position: relative; z-index: 1; display: flex; align-items: center; gap: 0.7rem; height: 100%; padding: 0 0.55rem 0 0.4rem; }
	.viz { width: 52px; height: 52px; flex: none; }
	.what { display: flex; flex-direction: column; min-width: 0; flex: 1; line-height: 1.2; }
	.title { font-family: var(--display); font-size: 1.08rem; text-decoration: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; padding-top: 0.15em; }
	a.title:hover { color: var(--accent); }
	.sub { font-size: 0.78rem; color: var(--muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
	.ctrls { display: flex; align-items: center; gap: 0.35rem; }
	.round {
		width: 42px; height: 42px; border-radius: 50%; border: 0; display: grid; place-items: center; cursor: pointer;
		background: var(--accent); color: #fff8ec; transition: transform 0.2s var(--ease), opacity 0.2s;
	}
	.round:disabled { opacity: 0.35; cursor: default; }
	.round:not(:disabled):active { transform: scale(0.92); }
	.round svg { width: 20px; height: 20px; fill: currentColor; }
	.round.ghost { background: transparent; color: var(--ink); width: 36px; height: 36px; }
	.round.ghost:hover { background: color-mix(in oklab, var(--ink) 8%, transparent); }
	.chip {
		display: flex; flex-direction: column; align-items: center; line-height: 1.05;
		border: 1px solid var(--line); background: transparent; border-radius: 14px; padding: 0.3rem 0.6rem; cursor: pointer;
		font-size: 0.66rem; letter-spacing: 0.1em; text-transform: uppercase; color: var(--muted); transition: 0.2s;
	}
	.chip .deva { font-size: 0.82rem; letter-spacing: 0; text-transform: none; color: var(--ink); }
	.chip[aria-pressed='true'] { background: var(--ink); border-color: var(--ink); color: var(--paper); }
	.chip[aria-pressed='true'] .deva { color: var(--haldi); }
	.thumb { position: absolute; right: 0; top: 0; height: 100%; width: 40%; object-fit: cover; opacity: 0.1; mask-image: linear-gradient(to left, black, transparent); pointer-events: none; }
	@media (max-width: 520px) {
		.chip .lbl { display: none; }
		.chip { padding: 0.45rem 0.5rem; }
		.sub { font-size: 0.72rem; }
	}
</style>
