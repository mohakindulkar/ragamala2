<script>
	// The season, drifting across the picture: blossom, embers, rain, petals, leaves or snow.
	import { onMount } from 'svelte';

	/** @type {{ season: string, amount?: number }} */
	let { season, amount = 1 } = $props();
	/** @type {HTMLCanvasElement} */
	let canvas;
	/** @typedef {{ x: number, y: number, vx: number, vy: number, r: number, turn: number, spin: number, phase: number, colour: string, life: number }} Bit */
	/** @type {Bit[]} */
	let bits = [];
	let flash = 0;

	/** Per season: how many (per 1000px of width), fall speed, size, colours and shape. */
	const KINDS = /** @type {Record<string, { n: number, vy: number, sway: number, r: [number, number], colours: string[], shape: 'petal' | 'rain' | 'dot' | 'ember' }>} */ ({
		Vasanta: { n: 34, vy: 0.75, sway: 0.9, r: [4, 8], colours: ['#ffe9f1', '#f7b6cf', '#ffe27a'], shape: 'petal' },
		Grishma: { n: 46, vy: -0.6, sway: 0.5, r: [1.5, 3.5], colours: ['#ffd76a', '#ffb03a', '#fff0b8'], shape: 'ember' },
		Varsha: { n: 170, vy: 15, sway: 0, r: [12, 26], colours: ['#e4f0ff'], shape: 'rain' },
		Sharad: { n: 26, vy: 0.55, sway: 1.1, r: [5, 9], colours: ['#ffffff', '#fff1d8', '#ffd3dc'], shape: 'petal' },
		Hemant: { n: 28, vy: 0.9, sway: 1.3, r: [5, 9], colours: ['#e2a93b', '#c7702c', '#f0cd76'], shape: 'petal' },
		Shishira: { n: 90, vy: 0.85, sway: 0.5, r: [1.4, 3.6], colours: ['#ffffff'], shape: 'dot' }
	});
	const rand = (/** @type {number} */ a, /** @type {number} */ b) => a + Math.random() * (b - a);
	const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

	/** Throws petals from a point, given in page coordinates. @param {number} px @param {number} py @param {string} colour @param {number} count */
	export function burst(px, py, colour, count) {
		if (still() || bits.length > 420) return;
		const box = canvas.getBoundingClientRect();
		for (let i = 0; i < count; i++) {
			bits.push({
				x: px - box.left, y: py - box.top, vx: rand(-2.2, 2.2), vy: rand(-4.4, -1.6), r: rand(5, 10),
				turn: rand(0, 6), spin: rand(-0.08, 0.08), phase: rand(0, 6), colour, life: 1
			});
		}
	}

	onMount(() => {
		if (still()) return;
		const g = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
		let w = 0, h = 0, frame = 0, last = performance.now(), time = 0;
		const fit = () => {
			const d = Math.min(devicePixelRatio, 1.5);
			w = canvas.clientWidth; h = canvas.clientHeight;
			canvas.width = w * d; canvas.height = h * d;
			g.setTransform(d, 0, 0, d, 0, 0);
		};
		const watch = new ResizeObserver(fit);
		watch.observe(canvas);
		fit();

		/** @type {Bit[]} */
		let drift = [];
		let current = '';
		const make = (/** @type {typeof KINDS[string]} */ k) => ({
			x: rand(-0.05, 1.05) * w, y: rand(0, 1) * h, vx: 0, vy: k.vy * rand(0.7, 1.3), r: rand(...k.r), turn: rand(0, 6),
			spin: rand(-0.02, 0.02), phase: rand(0, 6), colour: k.colours[Math.floor(Math.random() * k.colours.length)], life: 1
		});
		const petal = (/** @type {Bit} */ b) => {
			g.save();
			g.translate(b.x, b.y);
			g.rotate(b.turn);
			g.scale(1, 0.45 + 0.3 * Math.sin(b.phase + time * 0.04)); // tumbling
			g.beginPath();
			g.moveTo(-b.r, 0);
			g.quadraticCurveTo(0, -b.r, b.r, 0);
			g.quadraticCurveTo(0, b.r, -b.r, 0);
			g.fill();
			g.restore();
		};

		const draw = (/** @type {number} */ now) => {
			const dt = Math.min(3, (now - last) / 16.7);
			last = now;
			time += dt;
			const k = KINDS[season];
			if (current !== season) { current = season; drift = []; }
			const want = Math.round(k.n * (w / 1000 + 0.25) * amount);
			while (drift.length < want) drift.push(make(k));
			if (drift.length > want) drift.length = want;

			g.clearRect(0, 0, w, h);
			if (k.shape === 'rain') {
				// A soft glow of far-off lightning, never a hard flash.
				if (amount >= 1 && Math.random() < 0.0016 * dt) flash = 1;
				flash = Math.max(0, flash - 0.02 * dt);
				if (flash) { g.globalAlpha = 0.16 * Math.sin(flash * Math.PI); g.fillStyle = '#dfe9ff'; g.fillRect(0, 0, w, h); }
				g.strokeStyle = k.colours[0];
				g.lineWidth = 1.2;
				g.globalAlpha = 0.5;
				g.beginPath();
			}
			for (const b of drift) {
				b.y += b.vy * dt;
				b.x += (k.shape === 'rain' ? -2.2 : Math.sin(b.phase + time * 0.015) * k.sway) * dt;
				b.turn += b.spin * dt;
				if (b.y > h + 30 || b.y < -30) Object.assign(b, make(k), { y: k.vy > 0 ? -20 : h + 20 });
				if (k.shape === 'rain') { g.moveTo(b.x, b.y); g.lineTo(b.x - b.r * 0.15, b.y + b.r); continue; }
				g.fillStyle = b.colour;
				g.globalAlpha = k.shape === 'ember' ? 0.45 + 0.45 * Math.sin(b.phase + time * 0.06) : 0.9;
				if (k.shape === 'petal') petal(b);
				else { g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill(); }
			}
			if (k.shape === 'rain') g.stroke();

			bits = bits.filter((b) => b.life > 0);
			for (const b of bits) {
				b.vy += 0.055 * dt; b.vx *= 0.99;
				b.x += b.vx * dt; b.y += b.vy * dt; b.turn += b.spin * dt; b.life -= 0.009 * dt;
				g.fillStyle = b.colour;
				g.globalAlpha = Math.max(0, Math.min(1, b.life * 1.6));
				petal(b);
			}
			g.globalAlpha = 1;
			frame = requestAnimationFrame(draw);
		};
		frame = requestAnimationFrame(draw);
		return () => { cancelAnimationFrame(frame); watch.disconnect(); };
	});
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
	canvas { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
</style>
