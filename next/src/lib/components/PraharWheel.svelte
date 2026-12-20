<script>
	import { base } from '$app/paths';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { RAGAS, SEASONS, PRAHARS, praharFor, seasonForDate } from '$lib/data/ragas.js';
	import { media } from '$lib/audio/player.svelte.js';

	let nowD = $state(new Date());
	let hover = $state(/** @type {string|null} */ (null));
	onMount(() => {
		const t = setInterval(() => (nowD = new Date()), 20_000);
		return () => clearInterval(t);
	});

	const C = 300;
	const R_YEAR = 268, R_DAY_OUT = 226, R_DAY_IN = 116, R_BEAD = 166;
	// nudge beads whose hours sit close together (Dipak 18h / Sri 19h, Hindol 23h / Malkauns 1h)
	const NUDGE = { sri: 36, dipak: -22, hindol: 22, malkauns: -14, todi: 0, bhairav: 0 };
	const rad = (deg) => (deg * Math.PI) / 180;
	const pt = (r, deg) => [C + r * Math.cos(rad(deg)), C + r * Math.sin(rad(deg))];
	// midnight at the bottom, noon at the top
	const hourAngle = (h) => (h / 24) * 360 + 90;
	const seasonAngle = (i) => i * 60 - 90 + 30;

	function arc(r1, r2, a0, a1) {
		const [x0, y0] = pt(r2, a0), [x1, y1] = pt(r2, a1), [x2, y2] = pt(r1, a1), [x3, y3] = pt(r1, a0);
		const large = a1 - a0 > 180 ? 1 : 0;
		return `M${x0},${y0} A${r2},${r2} 0 ${large} 1 ${x1},${y1} L${x2},${y2} A${r1},${r1} 0 ${large} 0 ${x3},${y3}Z`;
	}

	const SKY = [
		[0, '#0d1330'], [4, '#1b2350'], [5.5, '#b9667a'], [7, '#f0bf7f'], [12, '#f6e6ac'],
		[16.5, '#efc165'], [18.4, '#c4502e'], [19.6, '#4a2a52'], [21, '#18204a'], [24, '#0d1330']
	];
	function mix(a, b, t) {
		const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
		const [A, B] = [p(a), p(b)];
		return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
	}
	function sky(h) {
		for (let i = 0; i < SKY.length - 1; i++) {
			const [h0, c0] = SKY[i], [h1, c1] = SKY[i + 1];
			if (h >= h0 && h <= h1) return mix(c0, c1, (h - h0) / (h1 - h0));
		}
		return SKY[0][1];
	}
	const SEGS = 96;
	const skySegs = Array.from({ length: SEGS }, (_, i) => {
		const h = (i / SEGS) * 24;
		return { d: arc(R_DAY_IN, R_DAY_OUT, hourAngle(h) - 0.2, hourAngle(h + 24 / SEGS) + 0.2), fill: sky(h + 12 / SEGS) };
	});

	const hourF = $derived(nowD.getHours() + nowD.getMinutes() / 60);
	const prahar = $derived(praharFor(nowD.getHours()));
	const season = $derived(seasonForDate(nowD));
	const seasonIdx = $derived(SEASONS.indexOf(season));
	const dayOfYearAngle = $derived.by(() => {
		// month-based position within the six two-month seasons (Vasanta = March)
		const m = (nowD.getMonth() - 2 + 12) % 12;
		const frac = (m + (nowD.getDate() - 1) / 31) / 12;
		return frac * 360 - 90;
	});
	const isDay = $derived(hourF > 5.8 && hourF < 18.6);

	const beads = RAGAS.map((r) => {
		const si = SEASONS.indexOf(r.season);
		const sA = seasonAngle(si) + (r.parent ? 14 : 0);
		const hA = hourAngle(r.hour);
		return { r, sA, hA, rB: R_BEAD + (NUDGE[r.id] || 0), anyHour: r.id === 'megh' };
	});

	/** thread from the season bead to its hour bead */
	function thread(b) {
		const [x0, y0] = pt(R_YEAR - 2, b.sA);
		const [x1, y1] = pt(b.rB, b.hA);
		let mid = (b.sA + b.hA) / 2;
		if (Math.abs(b.sA - b.hA) > 180) mid += 180;
		const [cx, cy] = pt(190, mid);
		return `M${x0},${y0} Q${cx},${cy} ${x1},${y1}`;
	}
	const fmt = (d) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
	const hovered = $derived(hover ? RAGAS.find((r) => r.id === hover) : null);
</script>

<figure class="wheel">
	<svg viewBox="0 0 600 600" role="group" aria-label="Clock of ragas: the year's six seasons around the twenty-four hours of the day">
		<defs>
			{#each beads as b}
				<clipPath id="clip-{b.r.id}"><circle r={b.r.parent ? 17 : 24} /></clipPath>
			{/each}
			<radialGradient id="core" cx="50%" cy="50%" r="50%">
				<stop offset="0%" stop-color="var(--paper)" />
				<stop offset="100%" stop-color="var(--bg)" />
			</radialGradient>
			<path id="yearText" d="M {C - 288},{C} A 288 288 0 1 1 {C + 288},{C} A 288 288 0 1 1 {C - 288},{C}" />
		</defs>

		<!-- year ring -->
		{#each SEASONS as s, i}
			{@const a0 = i * 60 - 90 + 1}
			{@const a1 = (i + 1) * 60 - 90 - 1}
			<path d={arc(R_YEAR - 18, R_YEAR + 10, a0, a1)} class="season" class:current={i === seasonIdx} />
			{@const [tx, ty] = pt(R_YEAR - 4, seasonAngle(i) - 13)}
			{@const lowerS = Math.sin(rad(seasonAngle(i) - 13)) > 0.2}
			<text x={tx} y={ty} class="slabel deva" text-anchor="middle" dominant-baseline="middle"
				transform="rotate({seasonAngle(i) - 13 + (lowerS ? -90 : 90)} {tx} {ty})">{s.deva}</text>
		{/each}
		<!-- today on the year ring -->
		{#each [pt(R_YEAR + 18, dayOfYearAngle)] as [x, y]}
			<path d="M{x},{y} l-6,-10 l12,0 z" class="today" transform="rotate({dayOfYearAngle - 90} {x} {y})" />
		{/each}

		<!-- day ring: the sky through 24 hours -->
		<g class="sky">
			{#each skySegs as s}<path d={s.d} fill={s.fill} />{/each}
		</g>
		<circle cx={C} cy={C} r={R_DAY_OUT} class="ruling" />
		<circle cx={C} cy={C} r={R_DAY_IN} class="ruling" />
		{#each PRAHARS as p}
			{@const [x0, y0] = pt(R_DAY_IN, hourAngle(p.start))}
			{@const [x1, y1] = pt(R_DAY_OUT, hourAngle(p.start))}
			<line x1={x0} y1={y0} x2={x1} y2={y1} class="tick" />
			{@const la = hourAngle(p.start + 1.5)}
			{@const [lx, ly] = pt(R_DAY_OUT - 11, la)}
			{@const lower = Math.sin(rad(la)) > 0.01}
			<text x={lx} y={ly} class="plabel" text-anchor="middle" dominant-baseline="middle"
				fill={p.start >= 6 && p.start < 18 ? '#3a2410' : '#f3e6c8'}
				transform="rotate({la + (lower ? -90 : 90)} {lx} {ly})">{p.name}</text>
		{/each}

		<!-- threads -->
		{#each beads as b}
			{#if !b.anyHour}
				<path d={thread(b)} class="thread" class:hot={hover === b.r.id} />
			{/if}
		{/each}

		<!-- core: the present moment -->
		<circle cx={C} cy={C} r={R_DAY_IN - 8} fill="url(#core)" class="corecircle" />
		<text x={C} y={C - 34} class="c-eyebrow" text-anchor="middle">{hovered ? hovered.season.name + ' · ' + hovered.hourLabel.split('·')[0] : season.english + ' · ' + prahar.en}</text>
		<text x={C} y={C + 10} class="c-big deva" text-anchor="middle">{hovered ? hovered.deva : prahar.deva}</text>
		<text x={C} y={C + 44} class="c-time" text-anchor="middle">{hovered ? hovered.epithet : fmt(nowD)}</text>

		<!-- the needle: sun by day, moon by night -->
		{#each [pt(R_DAY_OUT + 2, hourAngle(hourF))] as [nx, ny]}
			{@const [ix, iy] = pt(R_DAY_IN - 8, hourAngle(hourF))}
			<line x1={ix} y1={iy} x2={nx} y2={ny} class="needle" />
			<g transform="translate({nx} {ny})" class="orb">
				{#if isDay}
					<circle r="11" fill="#f6c343" stroke="#b5521f" stroke-width="1.5" />
					{#each Array(10) as _, i}
						<line x1="0" y1="-14" x2="0" y2="-19" stroke="#b5521f" stroke-width="1.6" transform="rotate({i * 36})" />
					{/each}
				{:else}
					<circle r="11" fill="#f3ecd6" stroke="#1d2747" stroke-width="1.2" />
					<circle r="9" cx="5" cy="-3" fill="var(--bg)" />
				{/if}
			</g>
		{/each}

		<!-- beads: each raga sits on its season and on its hour -->
		{#each beads as b}
			{@const [sx, sy] = pt(R_YEAR - 4, b.sA)}
			{#if !b.anyHour}
				<g class="bead small" class:hot={hover === b.r.id} transform="translate({sx} {sy})">
					<circle r="5.5" />
				</g>
			{/if}
			{#if !b.anyHour}
				{@const [hx, hy] = pt(b.rB, b.hA)}
				<a href="{base}/raga/{b.r.id}/" aria-label="{b.r.name}, {b.r.hourLabel}"
					onmouseenter={() => (hover = b.r.id)} onmouseleave={() => (hover = null)}
					onfocus={() => (hover = b.r.id)} onblur={() => (hover = null)}>
					<g class="bead" class:hot={hover === b.r.id} class:ragini={!!b.r.parent} transform="translate({hx} {hy})">
						<circle r={b.r.parent ? 20 : 27} class="ring" />
						<image href={media(`thumb/${b.r.painting}.webp`)} x="-30" y="-42" width="60" height="90" clip-path="url(#clip-{b.r.id})" preserveAspectRatio="xMidYMid slice" />
						<text y={b.r.parent ? 32 : 41} class="blabel" text-anchor="middle">{b.r.name}</text>
					</g>
				</a>
			{/if}
		{/each}

		<!-- Megh: the cloud raga, for any hour, drifts in the centre of the monsoon arc -->
		{#each beads.filter((b) => b.anyHour) as b}
			{@const [mx, my] = pt(R_YEAR - 4, b.sA)}
			<a href="{base}/raga/{b.r.id}/" aria-label="Megh, for any hour when the clouds gather"
				onmouseenter={() => (hover = b.r.id)} onmouseleave={() => (hover = null)}
				onfocus={() => (hover = b.r.id)} onblur={() => (hover = null)}>
				<g class="bead" class:hot={hover === b.r.id} transform="translate({mx} {my})">
					<circle r="27" class="ring cloud" />
					<image href={media(`thumb/${b.r.painting}.webp`)} x="-30" y="-42" width="60" height="90" clip-path="url(#clip-{b.r.id})" preserveAspectRatio="xMidYMid slice" />
					<text y="44" class="blabel" text-anchor="middle">Megh · any hour</text>
				</g>
			</a>
		{/each}
	</svg>
</figure>

<style>
	.wheel { margin: 0; width: 100%; max-width: 640px; aspect-ratio: 1; }
	.wheel > svg { width: 100%; height: 100%; overflow: visible; }
	.season { fill: color-mix(in oklab, var(--ink) 6%, transparent); stroke: var(--line); transition: fill 0.4s; }
	.season.current { fill: var(--haldi); stroke: var(--vermilion); }
	.slabel { font-size: 13px; fill: var(--ink); }
	.today { fill: var(--accent); }
	.ruling { fill: none; stroke: var(--ink); stroke-opacity: 0.4; }
	.tick { stroke: var(--ink); stroke-opacity: 0.35; }
	.plabel { font-size: 9.5px; letter-spacing: 0.12em; text-transform: uppercase; font-family: var(--body); }
	.thread { fill: none; stroke: var(--accent); stroke-width: 1; stroke-dasharray: 2 4; opacity: 0.45; transition: opacity 0.3s, stroke-width 0.3s; }
	.thread.hot { opacity: 1; stroke-width: 1.8; stroke-dasharray: none; }
	.corecircle { stroke: var(--line); }
	.c-eyebrow { font-size: 10px; letter-spacing: 0.2em; text-transform: uppercase; fill: var(--accent); font-family: var(--body); }
	.c-big { font-size: 40px; fill: var(--ink); }
	.c-time { font-size: 17px; fill: var(--muted); font-family: var(--display); }
	.needle { stroke: var(--ink); stroke-width: 1.4; stroke-opacity: 0.7; }
	.orb { filter: drop-shadow(0 0 6px rgb(255 200 80 / 0.6)); }
	.bead { transition: transform 0.35s var(--ease); cursor: pointer; }
	.bead .ring { fill: var(--paper); stroke: var(--vermilion); stroke-width: 3; transition: stroke-width 0.3s; }
	.bead .ring.cloud { stroke: #4a6fa0; stroke-dasharray: 3 2; }
	.bead.small circle { fill: var(--accent); stroke: var(--paper); stroke-width: 1.5; transition: r 0.3s; }
	.bead.small.hot circle { r: 9; }
	.bead image { transition: transform 0.4s var(--ease); }
	.blabel { font-family: var(--display); font-size: 13px; fill: var(--ink); paint-order: stroke; stroke: var(--bg); stroke-width: 4px; stroke-linejoin: round; }
	.bead.hot .ring { stroke-width: 5; }
	a:focus-visible { outline: none; }
	a:focus-visible .ring { stroke: var(--ink); stroke-width: 5; }
</style>
