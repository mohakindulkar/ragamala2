<script>
	// One page of the album turning over its left edge. The free edge always runs ahead of the spine, so
	// the sheet bends like paper. It is painted on a canvas as thin upright strips, each a little nearer
	// or further away than the last.
	import { onMount } from 'svelte';

	/** `back` plays it the other way: the page before comes over and settles on top. */
	/** @type {{ image: HTMLImageElement, back: boolean, ondone: () => void }} */
	let { image, back, ondone } = $props();

	const STRIPS = 120, LAG = 0.5, TIME = 1150;
	/** @type {HTMLCanvasElement} */
	let canvas;

	const ease = (/** @type {number} */ x) => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, x)))) / 2;

	onMount(() => {
		const pen = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
		const page = /** @type {HTMLElement} */ (canvas.parentElement);
		const w = page.clientWidth, h = page.clientHeight;
		// Room for the page to swing out to the left and rise towards the viewer.
		const left = w * 1.35, over = h * 0.16, sharp = Math.min(2, devicePixelRatio);
		canvas.width = (left + w * 1.1) * sharp;
		canvas.height = (h + over * 2) * sharp;
		pen.setTransform(sharp, 0, 0, sharp, left * sharp, over * sharp);
		const far = w * 5, step = w / STRIPS, cut = image.naturalWidth / STRIPS;

		/** @param {number} time 0 is flat in the album, 1 is turned right over */
		function paint(time) {
			pen.clearRect(-left, -over, left + w * 1.1, h + over * 2);
			let x = 0, z = 0;
			// Strips further along the sheet are always nearer to us, so painting them in order is enough.
			for (let i = 0; i < STRIPS; i++) {
				const turn = Math.PI * ease(time * (1 + LAG) - LAG * (1 - (i + 0.5) / STRIPS));
				const near = far / (far - z);
				const from = w / 2 + (x - w / 2) * near;
				x += step * Math.cos(turn);
				z += step * Math.sin(turn);
				const nearer = far / (far - z);
				const to = w / 2 + (x - w / 2) * nearer;
				const tall = (h * (near + nearer)) / 2, top = (h - tall) / 2;
				const front = to > from;
				const at = Math.min(from, to) - 0.3, wide = Math.abs(to - from) + 0.6;
				if (!front) { pen.fillStyle = '#e9dab8'; pen.fillRect(at, top, wide, tall); pen.globalAlpha = 0.09; }
				pen.drawImage(image, i * cut, 0, cut, image.naturalHeight, at, top, wide, tall);
				pen.globalAlpha = 1;
				// Paper darkens as it stands away from the light.
				pen.fillStyle = `rgb(28 15 5 / ${Math.sin(turn) * (front ? 0.45 : 0.35)})`;
				pen.fillRect(at, top, wide, tall);
			}
		}

		// Once over, the page has left the album; it melts away instead of lying across the room.
		const clock = canvas.animate([{ opacity: 1 }, { opacity: 1, offset: 0.72 }, { opacity: 0 }], { duration: TIME, fill: 'both', direction: back ? 'reverse' : 'normal' });
		let frame = 0;
		(function next() {
			const done = Math.min(1, Number(clock.currentTime ?? 0) / TIME);
			paint(back ? 1 - done : done);
			frame = requestAnimationFrame(next);
		})();
		let gone = false;
		clock.finished.then(() => gone || ondone(), () => {});
		return () => { gone = true; cancelAnimationFrame(frame); clock.cancel(); };
	});
</script>

<div class="page" class:back style:--time="{TIME}ms" aria-hidden="true">
	<div class="shadow"></div>
	<canvas bind:this={canvas}></canvas>
</div>

<style>
	.page, .shadow { position: absolute; inset: 0; }
	.page { pointer-events: none; }
	canvas { position: absolute; left: -135%; top: -16%; width: 245%; height: 132%; }
	/* The shadow the lifted page throws on the one below. */
	.shadow { background: linear-gradient(90deg, rgb(20 10 0 / 0.75), rgb(20 10 0 / 0.25)); animation: lift var(--time) ease-in-out both; }
	.back .shadow { animation-direction: reverse; }
	@keyframes lift { 0% { opacity: 0.75; } 60% { opacity: 0.35; } 85%, 100% { opacity: 0; } }
</style>
