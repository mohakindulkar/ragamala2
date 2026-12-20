<script>
	import { base } from '$app/paths';
	import { PARENTS, swaraOf } from '$lib/data/ragas.js';
	import { mutateDNA } from '$lib/audio/engine.js';
	import { playAlap, playRecording, player, media } from '$lib/audio/player.svelte.js';
	import { theme } from '$lib/theme.svelte.js';
	import { onMount } from 'svelte';

	$effect(() => { theme.raga = null; });

	const R_P = 175, R_R = 318, R_S = 420;
	const rad = (d) => (d * Math.PI) / 180;
	const P = (r, a) => [r * Math.cos(rad(a)), r * Math.sin(rad(a))];

	/** Flatten the family into positioned beads. */
	const nodes = [];
	const links = [];
	PARENTS.forEach((p, i) => {
		const a = i * 60 - 90;
		const [x, y] = P(R_P, a);
		const pid = p.id;
		nodes.push({ id: pid, kind: 'raga', name: p.name, raga: p, x, y, a, dna: p.dna, lineage: [pid] });
		links.push({ from: [0, 0], to: [x, y], lineage: [pid] });
		const n = p.family.length;
		p.family.forEach((m, j) => {
			const ra = a + (j - (n - 1) / 2) * 10.5;
			const [rx, ry] = P(R_R, ra);
			const rid = `${pid}/${m.name}`;
			const dna = mutateDNA(p.dna, m.mutation);
			nodes.push({ id: rid, kind: m.type, name: m.name, raga: p, member: m, x: rx, y: ry, a: ra, dna, lineage: [pid, rid] });
			links.push({ from: [x, y], to: [rx, ry], lineage: [pid, rid] });
			m.children.forEach((s, k) => {
				const sa = ra + (k - (m.children.length - 1) / 2) * 4.6;
				const [sx, sy] = P(R_S, sa);
				const sid = `${rid}/${s.name}`;
				nodes.push({ id: sid, kind: 'putra', name: s.name, raga: p, member: s, mother: m, x: sx, y: sy, a: sa, dna: mutateDNA(dna, s.mutation), lineage: [pid, rid, sid] });
				links.push({ from: [rx, ry], to: [sx, sy], lineage: [pid, rid, sid] });
			});
		});
	});
	const counts = {
		raga: nodes.filter((n) => n.kind === 'raga').length,
		ragini: nodes.filter((n) => n.kind === 'ragini').length,
		putra: nodes.filter((n) => n.kind === 'putra').length
	};

	/** @type {HTMLDivElement} */
	let scroller;
	onMount(() => {
		// on narrow screens the garland is wider than the viewport: start centred
		if (scroller.scrollWidth > scroller.clientWidth) scroller.scrollLeft = (scroller.scrollWidth - scroller.clientWidth) / 2;
	});

	let selected = $state(nodes[0]);
	let hover = $state(/** @type {any} */ (null));
	const focus = $derived(hover || selected);
	const lit = $derived(new Set(focus?.lineage || []));

	function curve([x0, y0], [x1, y1]) {
		const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
		// bow each thread slightly outward, like a hanging garland
		const k = 0.12;
		return `M${x0},${y0} Q${mx - (y1 - y0) * k},${my + (x1 - x0) * k} ${x1},${y1}`;
	}

	/** @param {any} n */
	function choose(n, play = true) {
		selected = n;
		if (!play) return;
		if (n.kind === 'raga') playRecording(n.raga.id);
		else playAlap(n.dna, {
			ragaId: n.raga.id,
			title: n.name,
			subtitle: `${n.kind === 'ragini' ? 'ragini' : 'ragaputra'} of ${n.kind === 'putra' ? n.mother.name : n.raga.name} · improvised`,
			voice: n.kind === 'ragini' ? 'flute' : 'pluck'
		});
	}
	/** @param {KeyboardEvent} e @param {any} n */
	const key = (e, n) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), choose(n));
	const scaleOf = (n) => n.dna.arohana.slice(0, -1).map((x) => swaraOf(x).s).join(' ');
	const labelAnchor = (a) => {
		const c = Math.cos(rad(a));
		return c > 0.2 ? 'start' : c < -0.2 ? 'end' : 'middle';
	};
</script>

<svelte:head><title>The garland — Rāgamālā</title></svelte:head>

<section class="wrap head">
	<p class="eyebrow">The family garland · <span class="deva">राग परिवार</span></p>
	<h1>A family strung on one thread</h1>
	<p class="muted">
		The ragas form a family tree: {counts.raga} ragas, {counts.ragini} raginis, {counts.putra} ragaputras. Tap a bead to hear it. The ragas play their recordings. Every ragini and son is improvised on the spot in its own variant of the parent's scale.
	</p>
</section>

<section class="stage wrap">
	<div class="scroller" bind:this={scroller}>
	<div class="svgbox">
		<svg viewBox="-520 -520 1040 1040" role="group" aria-label="Radial family tree of the ragas">
			<defs>
				{#each PARENTS as p}
					<clipPath id="g-{p.id}"><circle r="46" /></clipPath>
				{/each}
			</defs>
			<circle r={R_R} class="mala" />
			<circle r={R_S} class="mala faint" />
			<circle r={R_P} class="mala faint" />

			{#each links as l}
				<path d={curve(l.from, l.to)} class="thread" class:lit={l.lineage.every((id) => lit.has(id))} />
			{/each}

			<g class="core">
				<circle r="88" />
				<text y="-8" class="deva c1" text-anchor="middle">रागमाला</text>
				<text y="26" class="c2" text-anchor="middle">{counts.raga} · {counts.ragini} · {counts.putra}</text>
			</g>

			{#each nodes as n (n.id)}
				<g
					class="bead {n.kind}"
					class:lit={lit.has(n.id)}
					class:sel={selected?.id === n.id}
					class:playing={player.playing && player.current?.title === n.name && player.current?.ragaId === n.raga.id}
					transform="translate({n.x} {n.y})"
					role="button"
					tabindex="0"
					aria-label="{n.name}, {n.kind}{n.kind !== 'raga' ? ' of ' + (n.mother?.name || n.raga.name) : ''}"
					onclick={() => choose(n)}
					onkeydown={(e) => key(e, n)}
					onmouseenter={() => (hover = n)}
					onmouseleave={() => (hover = null)}
					onfocus={() => (hover = n)}
					onblur={() => (hover = null)}
				>
					{#if n.kind === 'raga'}
						<circle r="54" class="halo" />
						<circle r="50" class="ring" />
						<image href={media(`thumb/${n.raga.painting}.webp`)} x="-50" y="-75" width="100" height="150" clip-path="url(#g-{n.id})" preserveAspectRatio="xMidYMid slice" />
						<text y="74" text-anchor="middle" class="rname">{n.name}</text>
					{:else if n.kind === 'ragini'}
						<circle r="24" class="hit" />
						<circle r="16" class="ring" />
						<text y="5" text-anchor="middle" class="init">{n.name[0]}</text>
						{@const [lx, ly] = P(30, n.a)}
						<text x={lx} y={ly + 4} text-anchor={labelAnchor(n.a)} class="lbl">{n.name}</text>
					{:else}
						<circle r="15" class="hit" />
						<circle r="8" class="ring" />
						{@const [lx, ly] = P(16, n.a)}
						<text x={lx} y={ly + 3} text-anchor={labelAnchor(n.a)} class="lbl small">{n.name}</text>
					{/if}
				</g>
			{/each}
		</svg>
	</div>
	</div>

	<aside class="panel ruled" aria-live="polite">
		{#if focus}
			<p class="eyebrow">
				{focus.kind === 'raga' ? 'Raga · head of the household' : focus.kind === 'ragini' ? `Ragini · wife of ${focus.raga.name}` : `Ragaputra · son of ${focus.mother.name}`}
			</p>
			<h2>{focus.name}</h2>
			{#if focus.kind === 'raga'}
				<p class="deva big">{focus.raga.deva}</p>
				<p>{focus.raga.description}</p>
				<p class="muted small">{focus.raga.season.name} · {focus.raga.hourLabel}</p>
			{:else}
				{#if focus.member.description}<p>{focus.member.description}</p>{/if}
				{#if focus.member.mutation?.description}<p class="mut">♪ {focus.member.mutation.description}</p>{/if}
				{#if !focus.member.description && !focus.member.mutation?.description}
					<p class="muted">The archive has no description of {focus.name} yet, so the engine uses {focus.kind === 'putra' ? 'the mother' : 'the parent'}'s scale as it stands.</p>
				{/if}
			{/if}
			<p class="scale"><span class="eyebrow">Scale</span> {scaleOf(focus)}</p>
			<div class="actions">
				<button class="btn solid" onclick={() => choose(focus)}>
					<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a.6.6 0 0 0 .9.5l10.2-6.5a.6.6 0 0 0 0-1L8.9 5a.6.6 0 0 0-.9.5z" /></svg>
					Hear {focus.name}
				</button>
				<a class="btn" href="{base}/raga/{focus.raga.id}/">Folio of {focus.raga.name} →</a>
			</div>
		{/if}
	</aside>
</section>

<style>
	.head { padding: clamp(2rem, 5vw, 4rem) 0 1rem; max-width: 52rem; }
	h1 { font-size: var(--step-4); margin: 0.3rem 0 1rem; }
	.stage { display: grid; grid-template-columns: 1fr 340px; gap: 2rem; align-items: center; padding-bottom: 3rem; }
	.svgbox { aspect-ratio: 1; width: 100%; max-width: 820px; margin-inline: auto; }
	.svgbox > svg { width: 100%; height: 100%; overflow: visible; }
	.mala, .thread, .core { pointer-events: none; }
	.hit { fill: transparent; pointer-events: all; }
	.mala { fill: none; stroke: var(--gold); stroke-width: 1.5; stroke-dasharray: 1 7; stroke-linecap: round; }
	.mala.faint { opacity: 0.4; }
	.thread { fill: none; stroke: var(--ink); stroke-opacity: 0.18; stroke-width: 1.2; transition: stroke 0.3s, stroke-opacity 0.3s, stroke-width 0.3s; }
	.thread.lit { stroke: var(--accent); stroke-opacity: 1; stroke-width: 2.4; }
	.core circle { fill: var(--paper); stroke: var(--vermilion); stroke-width: 2; }
	.c1 { font-size: 34px; fill: var(--accent); }
	.c2 { font-size: 14px; letter-spacing: 0.2em; fill: var(--muted); font-family: var(--body); }
	.bead { cursor: pointer; outline: none; }
	.bead .ring { transition: transform 0.25s var(--ease), stroke-width 0.25s; }
	.bead.raga .ring { fill: var(--paper); stroke: var(--vermilion); stroke-width: 4; }
	.bead.raga .halo { fill: none; stroke: var(--haldi); stroke-width: 0; transition: stroke-width 0.3s; }
	.bead.raga.lit .halo, .bead.raga:focus-visible .halo { stroke-width: 6; }
	.rname { font-family: var(--display); font-size: 22px; fill: var(--ink); paint-order: stroke; stroke: var(--bg); stroke-width: 5px; }
	.bead.ragini .ring { fill: var(--haldi); stroke: var(--vermilion); stroke-width: 2; }
	.bead.putra .ring { fill: var(--jade); stroke: var(--jade-deep); stroke-width: 1.5; }
	.init { font-family: var(--display); font-size: 15px; fill: #3a1a0b; pointer-events: none; }
	.lbl { font-size: 14px; fill: var(--ink); font-family: var(--body); paint-order: stroke; stroke: var(--bg); stroke-width: 4px; opacity: 0.85; transition: opacity 0.2s; }
	.lbl.small { font-size: 11px; opacity: 0.6; }
	.bead.lit .lbl { opacity: 1; fill: var(--accent); }
	.bead.lit .ring, .bead:focus-visible .ring { transform: scale(1.25); }
	.bead.sel .ring { stroke: var(--ink); }
	.bead.playing .ring { animation: throb 1s ease-in-out infinite; }
	@keyframes throb { 50% { transform: scale(1.4); } }

	.panel { padding: 1.6rem; background: color-mix(in oklab, var(--paper) 70%, transparent); min-height: 320px; }
	.panel h2 { font-size: var(--step-3); margin: 0.3rem 0 0.4rem; }
	.big { font-size: var(--step-2); color: var(--accent); margin: 0 0 0.5rem; }
	.small { font-size: 0.85rem; }
	.mut { font-style: italic; color: var(--muted); }
	.scale { font-size: 0.9rem; color: var(--accent); }
	.scale .eyebrow { margin-right: 0.4rem; color: var(--muted); }
	.actions { display: flex; flex-direction: column; align-items: flex-start; gap: 0.6rem; margin-top: 1rem; }

	@media (max-width: 1000px) {
		.stage { grid-template-columns: 1fr; }
		.panel { min-height: 0; }
	}
	.scroller { min-width: 0; }
	@media (max-width: 700px) {
		.scroller { overflow-x: auto; margin-inline: -1.25rem; scrollbar-width: none; }
		.svgbox { width: 720px; max-width: none; }
	}
</style>
