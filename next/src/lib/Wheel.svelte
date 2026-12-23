<script>
	// The season wheel from the original home page. Drag it or tap a season; the hub is the way in.
	import { RAGAS } from './ragas.js';
	import { media } from './sound.svelte.js';
	import { t } from './tongue.svelte.js';
	import mandala from './art/mandala.svg';

	/** @type {{ index: number, onturn: (i: number) => void, href: string, onenter: (e: MouseEvent) => void }} */
	let { index, onturn, href, onenter } = $props();

	/** @type {SVGSVGElement} */
	let svg;
	let angle = $state(-240);
	let dragging = $state(false);

	const nearest = (/** @type {number} */ from, /** @type {number} */ to) => from + ((((to - from + 180) % 360) + 360) % 360) - 180;
	$effect(() => { if (!dragging) angle = nearest(angle, -60 * index); });

	const at = (/** @type {number} */ deg, /** @type {number} */ r) => {
		const a = ((deg - 90) * Math.PI) / 180;
		return `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
	};
	const wedge = `M 0 0 L ${at(-30, 88)} A 88 88 0 0 1 ${at(30, 88)} Z`;
	const rim = `M ${at(-30, 91.2)} A 91.2 91.2 0 0 1 ${at(30, 91.2)}`;

	/** @param {PointerEvent} e */
	function grab(e) {
		const box = svg.getBoundingClientRect();
		const bearing = (/** @type {PointerEvent} */ p) =>
			(Math.atan2(p.clientY - box.top - box.height / 2, p.clientX - box.left - box.width / 2) * 180) / Math.PI;
		const wedgeEl = /** @type {Element} */ (e.target).closest('[data-i]');
		let last = bearing(e), moved = 0;
		const move = (/** @type {PointerEvent} */ p) => {
			const now = bearing(p);
			const step = nearest(0, now - last);
			last = now;
			moved += Math.abs(step);
			if (moved > 4) dragging = true;
			if (dragging) angle += step;
		};
		const drop = () => {
			removeEventListener('pointermove', move);
			removeEventListener('pointerup', drop);
			removeEventListener('pointercancel', drop);
			if (dragging) {
				const i = ((Math.round(-angle / 60) % 6) + 6) % 6;
				dragging = false;
				onturn(i);
			} else if (wedgeEl) onturn(Number(wedgeEl.getAttribute('data-i')));
		};
		addEventListener('pointermove', move);
		addEventListener('pointerup', drop);
		addEventListener('pointercancel', drop);
	}
</script>

<div class="wheel">
	<svg viewBox="-103 -103 206 206" bind:this={svg} onpointerdown={grab} class:dragging role="group" aria-label="Season wheel">
		<defs>
			<clipPath id="wedge"><path d={wedge} /></clipPath>
			<path id="rim" d={rim} />
		</defs>
		<g class="turning" style:transform="rotate({angle}deg)">
			<circle r="101" fill="var(--sindoor)" />
			<circle r="99" fill="var(--milk)" />
			{#each RAGAS as r, i (r.id)}
				<g
					transform="rotate({i * 60})" data-i={i} class="season" class:now={i === index}
					role="button" tabindex="0" aria-pressed={i === index} aria-label="{t(r.season)}, {t(r.english)}"
					onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onturn(i); } }}
				>
					<g clip-path="url(#wedge)">
						<image href={media(`img/${r.image}.webp`)} x={-190 * (parseFloat(r.focus) / 100)} y="-100" width="190" height="107" preserveAspectRatio="none" />
						<path class="veil" d={wedge} fill={r.light} />
					</g>
					<path class="edge" d={wedge} />
					<text><textPath href="#rim" startOffset="50%" text-anchor="middle">{t(r.season)}</textPath></text>
				</g>
			{/each}
		</g>
		<circle r="46" fill="var(--milk)" stroke="var(--sindoor)" />
		<image class="mandala" href={mandala} x="-46" y="-46" width="92" height="92" />
	</svg>
	<a class="hub" {href} onclick={onenter}><span>{t('Enter the music room')}</span></a>
</div>

<style>
	.wheel { position: relative; aspect-ratio: 1; container-type: inline-size; }
	svg { display: block; width: 100%; height: 100%; overflow: visible; touch-action: none; cursor: grab; user-select: none; filter: drop-shadow(0 6px 18px rgb(20 10 0 / 0.45)); }
	svg.dragging { cursor: grabbing; }
	.turning { transition: transform 1.3s cubic-bezier(0.22, 1.25, 0.36, 1); }
	.dragging .turning { transition: none; }
	.edge { fill: none; stroke: var(--sindoor); stroke-width: 1.2; }
	.veil { opacity: 0.55; transition: opacity 0.6s; mix-blend-mode: multiply; }
	.season:hover .veil { opacity: 0.2; }
	.now .veil { opacity: 0; }
	.season { cursor: pointer; outline: none; }
	.season:focus-visible .edge { stroke: var(--ink); stroke-width: 3; }
	text { font: 7.2px var(--display); fill: var(--ink); }
	.now text { fill: var(--lac); font-size: 8.4px; }
	.mandala { transform-origin: 0 0; animation: spin 80s linear infinite; pointer-events: none; }
	@keyframes spin { to { transform: rotate(360deg); } }

	.hub {
		position: absolute; inset: 35.5%; border-radius: 50%; display: grid; place-items: center; text-align: center;
		background: var(--ink); color: var(--milk); text-decoration: none; font: 5.1cqw/1.14 var(--display); padding: 2cqw;
		box-shadow: 0 0 0 0.7cqw var(--haldi); transition: background 0.2s, scale 0.35s cubic-bezier(0.2, 1.6, 0.4, 1);
	}
	:global(html:not([lang='en'])) .hub { font-size: 4.1cqw; }
	.hub::before { content: ''; position: absolute; inset: 0; border-radius: 50%; border: 0.8cqw solid var(--haldi); animation: call 2.6s ease-out infinite; }
	@keyframes call { from { scale: 1; opacity: 0.9; } 70%, to { scale: 1.42; opacity: 0; } }
	.hub:hover { background: var(--lac); scale: 1.06; }
</style>
