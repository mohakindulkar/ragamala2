<script>
	// A creeper that climbs around the painting while the music plays. Its five lotuses are the raga's raginis,
	// the blossoming family tree of the original site.
	import { onMount } from 'svelte';
	import Flora from './Flora.svelte';
	import { t } from './tongue.svelte.js';

	/** @type {{ raga: { name: string, id: string, bloom: string, raginis: { name: string }[] }, open: boolean, onpick: (name: string) => void }} */
	let { raga, open, onpick } = $props();

	// In the wall painting's own 1920 by 1034 units, up the side of the folio and along its top.
	const stem = 'M 690 780 C 668 690 700 610 684 520 C 670 430 700 340 686 240 C 678 150 676 82 760 70 C 830 60 900 80 960 68';
	/** @type {SVGPathElement | undefined} */
	let path = $state.raw();
	/** @type {{ x: number, y: number, angle: number, kind: string, flip: number, delay: number }[]} */
	let leaves = $state([]);

	onMount(() => {
		if (!path) return;
		const length = path.getTotalLength();
		const kinds = ['leaf', 'double-leafs', 'bud', 'leaf', 'branch-l'];
		leaves = Array.from({ length: 13 }, (_, i) => {
			const d = ((i + 0.6) / 13.4) * length;
			const a = path.getPointAtLength(d), b = path.getPointAtLength(d + 1);
			return { x: a.x, y: a.y, angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI + 90, kind: kinds[i % 5], flip: i % 2 ? 1 : -1, delay: 0.15 + (i / 13) * 1.5 };
		});
	});

	/** Where each lotus sits on the left half; the right half mirrors it. */
	const spots = [
		{ x: 682, y: 610, turn: -62, delay: 0.7 },
		{ x: 682, y: 262, turn: -48, delay: 1.3 }
	];

	/** Each lotus opens its ragini's story. @param {number} i */
	const flower = (i) => ({
		role: 'button', tabindex: open ? 0 : -1, 'aria-label': t(raga.raginis[i].name),
		onclick: () => onpick(raga.raginis[i].name),
		onkeydown: (/** @type {KeyboardEvent} */ e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onpick(raga.raginis[i].name); } }
	});
</script>

<!-- A double name stands on two lines, clear of the instruments. -->
{#snippet name(/** @type {number} */ i, /** @type {number} */ x)}
	{@const [first, second] = t(raga.raginis[i].name).split('-')}
	{#if second}<tspan {x} dy="-1em">{first}-</tspan><tspan {x} dy="1em">{second}</tspan>{:else}{first}{/if}
{/snippet}

<Flora />
<svg viewBox="0 0 1920 1034" class:open style:--bloom={raga.bloom} role="group" aria-label={t(raga.name)} aria-hidden={!open}>
	{#each [1, -1] as side}
		<g transform={side === 1 ? undefined : 'translate(1920 0) scale(-1 1)'}>
			<path class="stem" d={stem} pathLength="1" bind:this={path} />
			{#each leaves as l}
				<g transform="translate({l.x} {l.y}) rotate({l.angle}) scale({l.flip * 0.42} 0.42)">
					<use href="#{l.kind}" class="leaf" style:transition-delay="{open ? l.delay : 0}s" />
				</g>
			{/each}
			{#each spots as s, i}
				<g transform="translate({s.x} {s.y}) rotate({s.turn})">
					<g class="lotus" {...flower(side === 1 ? i : 4 - i)} style:transition-delay="{open ? s.delay : 0}s"><use class="pulse" href="#lotus" x="-48" y="-104" width="96" height="106" /></g>
				</g>
			{/each}
		</g>
	{/each}
	<g transform="translate(960 104) scale(0.72)"><g class="lotus" {...flower(2)} style:transition-delay="{open ? 1.7 : 0}s"><use class="pulse" href="#lotus" x="-54" y="-118" width="108" height="119" /></g></g>

	{#key raga.id}
		<g class="names">
			<text x="606" y="520" text-anchor="end" aria-hidden="true" onclick={() => onpick(raga.raginis[0].name)} style:transition-delay="{open ? 1.2 : 0}s">{@render name(0, 606)}</text>
			<text x="586" y="222" text-anchor="end" aria-hidden="true" onclick={() => onpick(raga.raginis[1].name)} style:transition-delay="{open ? 1.7 : 0}s">{@render name(1, 586)}</text>
			<text x="1012" y="78" aria-hidden="true" onclick={() => onpick(raga.raginis[2].name)} style:transition-delay="{open ? 2 : 0}s">{@render name(2, 1016)}</text>
			<text x="1334" y="222" aria-hidden="true" onclick={() => onpick(raga.raginis[3].name)} style:transition-delay="{open ? 1.7 : 0}s">{@render name(3, 1334)}</text>
			<text x="1314" y="520" aria-hidden="true" onclick={() => onpick(raga.raginis[4].name)} style:transition-delay="{open ? 1.2 : 0}s">{@render name(4, 1314)}</text>
		</g>
	{/key}
</svg>

<style>
	svg { width: 100%; height: 100%; inset: 0; pointer-events: none; overflow: visible; }
	.stem { fill: none; stroke: #24461f; stroke-width: 6; stroke-linecap: round; stroke-dasharray: 1 1; stroke-dashoffset: 1; opacity: 0; transition: stroke-dashoffset 0.6s ease-in, opacity 0.2s 0.5s; }
	.open .stem { stroke-dashoffset: 0; opacity: 1; transition: stroke-dashoffset 1.9s cubic-bezier(0.4, 0, 0.3, 1), opacity 0.1s; }
	.leaf { fill: #2f6129; scale: 0; transition: scale 0.35s; }
	.open .leaf { scale: 1; transition: scale 0.7s cubic-bezier(0.2, 1.7, 0.4, 1); }
	.lotus { scale: 0; transition: scale 0.35s; color: var(--bloom); stroke: rgb(20 20 0 / 0.55); stroke-width: 5; paint-order: stroke; }
	.open .lotus { scale: 1; transition: scale 0.9s cubic-bezier(0.2, 1.6, 0.4, 1); }
	/* Blooming is slow and the pulse changes every frame, so they sit on separate elements. */
	.pulse { scale: calc(1 + var(--level) * 0.25); }
	.open .lotus, .open .names text { pointer-events: auto; cursor: pointer; }
	.lotus:hover .pulse { filter: brightness(1.15); }
	.lotus:focus-visible { outline: 3px solid var(--ink); outline-offset: 4px; box-shadow: none; }
	.names text:hover { fill: var(--lac); }
	.names text { font: 34px var(--display); fill: var(--ink); paint-order: stroke; stroke: var(--milk); stroke-width: 9px; stroke-linejoin: round; opacity: 0; transition: opacity 0.3s; }
	.open .names text { opacity: 1; transition: opacity 0.8s; }
	@media (max-aspect-ratio: 1/1), (max-height: 520px) { .names { display: none; } }
</style>
