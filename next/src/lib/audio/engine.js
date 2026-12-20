// Ragamala sound engine: everything here is synthesised in the browser, apart
// from the recorded lead tracks. Plucked strings use Karplus–Strong, the
// tanpura adds a jawari buzz, the tabla and pakhawaj are tuned membranes, and
// the alap generator improvises within each raga's (or ragini's) scale.
import { parseNote } from '$lib/data/ragas.js';

/** @type {AudioContext | null} */
let ctx = null;
/** @type {GainNode} */ let master;
/** @type {GainNode} */ let leadBus;
/** @type {GainNode} */ let synthBus;
/** @type {GainNode} */ let droneBus;
/** @type {GainNode} */ let percBus;
/** @type {AnalyserNode} */ let analyser;
/** @type {ConvolverNode} */ let reverb;

const noteListeners = new Set();
/** @param {(e: {midi:number, pc:string, at:number}) => void} fn */
export function onNote(fn) {
	noteListeners.add(fn);
	return () => noteListeners.delete(fn);
}
function emitNote(midi, when, token = null) {
	const delay = Math.max(0, (when - (ctx?.currentTime ?? 0)) * 1000);
	setTimeout(() => (token == null || token === phraseToken) && noteListeners.forEach((fn) => fn({ midi, pc: PCS[((midi % 12) + 12) % 12], at: when })), delay);
}
const PCS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

function impulse(seconds = 2.8, decay = 2.6) {
	const sr = ctx.sampleRate, n = Math.floor(sr * seconds);
	const buf = ctx.createBuffer(2, n, sr);
	for (let c = 0; c < 2; c++) {
		const d = buf.getChannelData(c);
		for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay);
	}
	return buf;
}

/** Lazily creates (and resumes) the AudioContext. Call from a user gesture. */
export function ensureAudio() {
	if (typeof window === 'undefined') return null;
	if (!ctx) {
		ctx = new (window.AudioContext || window.webkitAudioContext)();
		master = ctx.createGain();
		master.gain.value = 0.9;
		const comp = ctx.createDynamicsCompressor();
		comp.threshold.value = -16; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25;
		analyser = ctx.createAnalyser();
		analyser.fftSize = 512;
		analyser.smoothingTimeConstant = 0.82;
		master.connect(comp).connect(analyser).connect(ctx.destination);

		reverb = ctx.createConvolver();
		reverb.buffer = impulse();
		const wet = ctx.createGain(); wet.gain.value = 0.32;
		reverb.connect(wet).connect(master);

		leadBus = ctx.createGain(); leadBus.connect(master);
		synthBus = ctx.createGain(); synthBus.gain.value = 0.8; synthBus.connect(master); synthBus.connect(reverb);
		droneBus = ctx.createGain(); droneBus.gain.value = 0; droneBus.connect(master); droneBus.connect(reverb);
		percBus = ctx.createGain(); percBus.gain.value = 0; percBus.connect(master);
		const percVerb = ctx.createGain(); percVerb.gain.value = 0.25; percBus.connect(percVerb).connect(reverb);
	}
	if (ctx.state === 'suspended') ctx.resume();
	return ctx;
}
export const getAnalyser = () => analyser;
export const now = () => ctx?.currentTime ?? 0;

/* ------------------------------------------------------------------ */
/*  Karplus–Strong plucked string                                      */
/* ------------------------------------------------------------------ */
const pluckCache = new Map();
/**
 * @param {number} freq
 * @param {{t60?:number, bright?:number, buzz?:number}} o
 */
function pluckBuffer(freq, { t60 = 2.4, bright = 0.6, buzz = 0 } = {}) {
	const key = `${freq.toFixed(2)}|${t60}|${bright}|${buzz}`;
	if (pluckCache.has(key)) return pluckCache.get(key);
	const sr = ctx.sampleRate;
	const dur = Math.min(t60 * 1.1, 7);
	const n = Math.floor(sr * dur);
	const buffer = ctx.createBuffer(1, n, sr);
	const out = buffer.getChannelData(0);
	const L = Math.max(2, Math.round(sr / freq - 0.5));
	const line = new Float32Array(L);
	// excitation: filtered noise, brighter = less smoothing
	let prev = 0;
	for (let i = 0; i < L; i++) {
		const r = Math.random() * 2 - 1;
		prev = prev + bright * (r - prev);
		line[i] = prev;
	}
	const decay = Math.pow(0.001, 1 / (freq * t60));
	let idx = 0;
	for (let i = 0; i < n; i++) {
		const a = line[idx], b = line[(idx + 1) % L];
		let y = a;
		if (buzz > 0) y = Math.tanh(y * (1 + buzz * 6)) * (1 - buzz * 0.35) + y * buzz * 0.2; // jawari
		out[i] = y;
		line[idx] = decay * 0.5 * (a + b);
		idx = (idx + 1) % L;
	}
	// fade the tail
	const fade = Math.floor(sr * 0.05);
	for (let i = 0; i < fade; i++) out[n - 1 - i] *= i / fade;
	pluckCache.set(key, buffer);
	return buffer;
}

/**
 * A plucked note, optionally sliding (meend) to another pitch.
 * @param {number} midi @param {number} when
 * @param {{dur?:number, glideTo?:number, glideTime?:number, gain?:number, bus?:AudioNode, t60?:number, bright?:number, buzz?:number, pan?:number}} o
 */
export function pluck(midi, when, o = {}) {
	const { dur = 1.6, glideTo, glideTime = 0.2, gain = 0.5, bus = synthBus, t60 = 2.4, bright = 0.62, buzz = 0.12, pan = 0, token = null } = o;
	const src = ctx.createBufferSource();
	src.buffer = pluckBuffer(mtof(midi), { t60, bright, buzz });
	const g = ctx.createGain();
	g.gain.setValueAtTime(gain, when);
	g.gain.setTargetAtTime(0, when + dur, 0.12);
	const p = ctx.createStereoPanner(); p.pan.value = pan;
	src.connect(g).connect(p).connect(bus);
	if (glideTo != null) {
		const ratio = Math.pow(2, (glideTo - midi) / 12);
		src.playbackRate.setValueAtTime(1, when + Math.max(0.05, dur - glideTime - 0.05));
		src.playbackRate.linearRampToValueAtTime(ratio, when + dur - 0.05);
	}
	src.start(when);
	src.stop(when + dur + 0.8);
	emitNote(midi, when, token);
	return src;
}

/**
 * Bansuri-like breathy flute voice.
 * @param {number} midi @param {number} when
 * @param {{dur?:number, glideFrom?:number, glideTime?:number, gain?:number}} o
 */
export function flute(midi, when, o = {}) {
	const { dur = 1, glideFrom, glideTime = 0.15, gain = 0.22, bus = synthBus, token = null } = o;
	const f = mtof(midi + 12);
	const osc = ctx.createOscillator(); osc.type = 'sine';
	const osc2 = ctx.createOscillator(); osc2.type = 'triangle';
	const g2 = ctx.createGain(); g2.gain.value = 0.18;
	const start = glideFrom != null ? mtof(glideFrom + 12) : f;
	for (const o2 of [osc, osc2]) {
		o2.frequency.setValueAtTime(start, when);
		if (glideFrom != null) o2.frequency.exponentialRampToValueAtTime(f, when + glideTime);
	}
	// vibrato that blooms after the attack
	const lfo = ctx.createOscillator(); lfo.frequency.value = 5.2;
	const lfoG = ctx.createGain(); lfoG.gain.setValueAtTime(0, when);
	lfoG.gain.linearRampToValueAtTime(f * 0.006, when + Math.min(0.5, dur * 0.6));
	lfo.connect(lfoG); lfoG.connect(osc.frequency); lfoG.connect(osc2.frequency);
	// breath
	const nb = ctx.createBufferSource();
	nb.buffer = noiseBuffer();
	nb.loop = true;
	const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 1.5; bp.Q.value = 1.2;
	const ng = ctx.createGain(); ng.gain.value = 0.05;
	const env = ctx.createGain();
	env.gain.setValueAtTime(0.0001, when);
	env.gain.exponentialRampToValueAtTime(gain, when + 0.08);
	env.gain.setValueAtTime(gain, when + Math.max(0.09, dur - 0.08));
	env.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.12);
	osc.connect(env); osc2.connect(g2).connect(env); nb.connect(bp).connect(ng).connect(env);
	env.connect(bus);
	for (const s of [osc, osc2, lfo, nb]) { s.start(when); s.stop(when + dur + 0.2); }
	emitNote(midi, when, token);
}

let _noise;
function noiseBuffer() {
	if (_noise) return _noise;
	const n = ctx.sampleRate * 1.5;
	_noise = ctx.createBuffer(1, n, ctx.sampleRate);
	const d = _noise.getChannelData(0);
	for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
	return _noise;
}

/* ------------------------------------------------------------------ */
/*  Tanpura drone                                                      */
/* ------------------------------------------------------------------ */
let droneTimer = null;
let droneNotes = [55, 60, 60, 48]; // Pa(low) Sa Sa Sa(lower)
let droneNext = 0;
let droneStep = 0;

/** Picks the tanpura's first string from the raga: Pa, or Ma when there is no Pa, or Ni. */
export function tuneDrone(dna) {
	const pcs = new Set((dna?.arohana || []).map((n) => parseNote(n)?.pc));
	const first = pcs.has('G') ? 55 : pcs.has('F') ? 53 : pcs.has('B') ? 59 : 55;
	droneNotes = [first, 60, 60, 48];
}

export function startDrone() {
	ensureAudio();
	droneBus.gain.cancelScheduledValues(ctx.currentTime);
	droneBus.gain.setTargetAtTime(0.55, ctx.currentTime, 0.4);
	if (droneTimer) return;
	droneNext = ctx.currentTime + 0.05;
	droneStep = 0;
	const cycle = [0.0, 0.62, 0.62, 0.62, 1.0];
	droneTimer = setInterval(() => {
		while (droneNext < ctx.currentTime + 0.4) {
			const midi = droneNotes[droneStep % 4] - 12;
			const src = ctx.createBufferSource();
			src.buffer = pluckBuffer(mtof(midi), { t60: 5, bright: 0.35, buzz: 0.55 });
			const g = ctx.createGain(); g.gain.value = 0.45;
			const p = ctx.createStereoPanner(); p.pan.value = [-0.3, -0.1, 0.1, 0.3][droneStep % 4];
			src.connect(g).connect(p).connect(droneBus);
			src.start(droneNext);
			droneNext += cycle[(droneStep % 4) + 1];
			droneStep++;
		}
	}, 90);
}
export function stopDrone() {
	if (!ctx) return;
	droneBus.gain.setTargetAtTime(0, ctx.currentTime, 0.5);
	const t = droneTimer;
	droneTimer = null;
	setTimeout(() => t && clearInterval(t), 50);
}

/* ------------------------------------------------------------------ */
/*  Tabla & pakhawaj                                                   */
/* ------------------------------------------------------------------ */
function membrane(when, { f, f2 = f, decay = 0.3, gain = 0.5, partials = [1], noise = 0, noiseF = 3000 }) {
	const env = ctx.createGain();
	env.gain.setValueAtTime(gain, when);
	env.gain.exponentialRampToValueAtTime(0.0008, when + decay);
	env.connect(percBus);
	partials.forEach((ratio, i) => {
		const o = ctx.createOscillator();
		o.type = 'sine';
		o.frequency.setValueAtTime(f * ratio, when);
		if (f2 !== f) o.frequency.exponentialRampToValueAtTime(f2 * ratio, when + decay * 0.7);
		const g = ctx.createGain(); g.gain.value = 1 / (i + 1.6);
		o.connect(g).connect(env);
		o.start(when); o.stop(when + decay + 0.05);
	});
	if (noise) {
		const n = ctx.createBufferSource(); n.buffer = noiseBuffer();
		const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = noiseF; bp.Q.value = 0.9;
		const ng = ctx.createGain();
		ng.gain.setValueAtTime(noise, when); ng.gain.exponentialRampToValueAtTime(0.001, when + 0.05);
		n.connect(bp).connect(ng).connect(percBus);
		n.start(when); n.stop(when + 0.08);
	}
}

const TABLA_SA = mtof(61); // dayan tuned near Sa
const STROKES = {
	tabla: {
		na: (t) => membrane(t, { f: TABLA_SA, decay: 0.32, gain: 0.32, partials: [1, 2, 3, 4.1], noise: 0.25 }),
		tin: (t) => membrane(t, { f: TABLA_SA, decay: 0.5, gain: 0.26, partials: [1, 2.01, 3.02], noise: 0.08 }),
		ta: (t) => membrane(t, { f: TABLA_SA * 2, decay: 0.12, gain: 0.25, partials: [1, 1.5], noise: 0.35, noiseF: 4500 }),
		ge: (t) => membrane(t, { f: 98, f2: 74, decay: 0.55, gain: 0.55, partials: [1, 1.9] }),
		ka: (t) => membrane(t, { f: 140, decay: 0.06, gain: 0.3, noise: 0.4, noiseF: 900 })
	},
	pakhawaj: {
		na: (t) => membrane(t, { f: TABLA_SA / 2, decay: 0.35, gain: 0.34, partials: [1, 2, 2.9], noise: 0.2, noiseF: 2200 }),
		tin: (t) => membrane(t, { f: TABLA_SA / 2, decay: 0.55, gain: 0.3, partials: [1, 2] }),
		ta: (t) => membrane(t, { f: TABLA_SA, decay: 0.1, gain: 0.3, noise: 0.45, noiseF: 2600 }),
		ge: (t) => membrane(t, { f: 72, f2: 62, decay: 0.7, gain: 0.65, partials: [1, 1.6, 2.3] }),
		ka: (t) => membrane(t, { f: 110, decay: 0.07, gain: 0.35, noise: 0.5, noiseF: 700 })
	}
};
const BOL = {
	dha: ['ge', 'na'], dhin: ['ge', 'tin'], dhi: ['ge', 'tin'], na: ['na'], tin: ['tin'], ta: ['ta'],
	ge: ['ge'], ka: ['ka'], ti: ['ta'], '-': []
};
/** Tals: teental (16) for tabla, chautal (12) for pakhawaj. */
export const TALS = {
	tabla: { name: 'Teentaal', beats: 16, bols: 'dha dhin dhin dha dha dhin dhin dha dha tin tin ta ta dhin dhin dha'.split(' ') },
	pakhawaj: { name: 'Chautaal', beats: 12, bols: 'dha dha dhin ta ka dha dhin ta ti ta ka ge'.split(' ') }
};

let percTimer = null;
const perc = { kind: 'tabla', bpm: 72, step: 0, next: 0 };
const beatListeners = new Set();
/** @param {(e:{beat:number, bol:string, kind:string}) => void} fn */
export function onBeat(fn) { beatListeners.add(fn); return () => beatListeners.delete(fn); }

/** @param {'tabla'|'pakhawaj'} kind @param {number} bpm */
export function startPercussion(kind = 'tabla', bpm = 72) {
	ensureAudio();
	perc.kind = kind; perc.bpm = bpm;
	percBus.gain.cancelScheduledValues(ctx.currentTime);
	percBus.gain.setTargetAtTime(0.85, ctx.currentTime, 0.1);
	if (percTimer) return;
	perc.step = 0;
	perc.next = ctx.currentTime + 0.08;
	percTimer = setInterval(() => {
		while (perc.next < ctx.currentTime + 0.25) {
			const tal = TALS[perc.kind];
			const beat = perc.step % tal.beats;
			const bol = tal.bols[beat];
			const t = perc.next + (Math.random() - 0.5) * 0.008; // human
			(BOL[bol] || []).forEach((s) => STROKES[perc.kind][s](t));
			const accent = beat === 0 ? 1 : 0;
			if (accent) STROKES[perc.kind].ge(t);
			const delay = Math.max(0, (t - ctx.currentTime) * 1000);
			setTimeout(() => beatListeners.forEach((fn) => fn({ beat, bol, kind: perc.kind })), delay);
			perc.next += 60 / perc.bpm;
			perc.step++;
		}
	}, 50);
}
/** @param {number} bpm */
export function setTempo(bpm) { perc.bpm = bpm; }
export function stopPercussion() {
	if (!ctx) return;
	percBus.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
	const t = percTimer; percTimer = null;
	setTimeout(() => t && clearInterval(t), 30);
}

/* ------------------------------------------------------------------ */
/*  Recorded lead tracks                                               */
/* ------------------------------------------------------------------ */
/** @type {{el: HTMLAudioElement, node: MediaElementAudioSourceNode, gain: GainNode} | null} */
let lead = null;

/** Crossfades to a recorded track. Resolves when playback has started. */
export async function playTrack(url, { loop = true, volume = 1 } = {}) {
	ensureAudio();
	const old = lead;
	const el = new Audio();
	el.src = url;
	el.loop = loop;
	el.crossOrigin = 'anonymous';
	el.preload = 'auto';
	const node = ctx.createMediaElementSource(el);
	const gain = ctx.createGain();
	gain.gain.value = 0.0001;
	node.connect(gain).connect(leadBus);
	lead = { el, node, gain };
	if (old) fadeOutAndDrop(old);
	await el.play();
	gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.35);
	return el;
}
function fadeOutAndDrop(t) {
	t.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
	setTimeout(() => { t.el.pause(); t.el.src = ''; t.node.disconnect(); }, 1600);
}
export function stopTrack() {
	if (lead) { fadeOutAndDrop(lead); lead = null; }
}
export const currentTrackEl = () => lead?.el ?? null;

/* ------------------------------------------------------------------ */
/*  Alap generator                                                     */
/* ------------------------------------------------------------------ */
const ORD = { '1st': 0, '2nd': 1, '3rd': 2, '4th': 3, '5th': 4, '6th': 5, '7th': 6 };
const BASE = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

/**
 * Applies a ragini/putra "musical mutation" to its parent's DNA.
 * Reads structured fields and, where the archive only describes the change in
 * prose ("Drops the 5th", "Raises the 4th", "Adds a natural 3rd (E4)"), the prose.
 * @param {any} dna @param {any} mutation
 */
export function mutateDNA(dna, mutation) {
	if (!mutation) return dna;
	let pcs = uniq((dna.arohana || []).map((n) => parseNote(n)?.pc).filter(Boolean));
	const flat = [...(mutation.flatten || []), ...(mutation.flattenNotes || [])];
	const lower = { D: 'Db', E: 'Eb', A: 'Ab', B: 'Bb', 'F#': 'F', G: 'F#' };
	for (const n of flat) {
		const pc = parseNote(n)?.pc;
		if (!pc) continue;
		if (pcs.includes(pc) && lower[pc]) pcs = pcs.map((p) => (p === pc ? lower[pc] : p));
		else if (!pcs.includes(pc)) {
			// "flatten to Eb" style: replace the natural neighbour with the given note
			const nat = pc[0];
			pcs = pcs.filter((p) => p[0] !== nat).concat(pc);
		}
	}
	const desc = mutation.description || '';
	let m;
	if ((m = /drops the (\d(?:st|nd|rd|th))/i.exec(desc))) {
		const letter = BASE[ORD[m[1]]];
		pcs = pcs.filter((p) => p[0] !== letter || p === 'C');
	}
	if ((m = /raises the (\d(?:st|nd|rd|th))/i.exec(desc))) {
		const letter = BASE[ORD[m[1]]];
		const up = { F: 'F#', Db: 'D', Eb: 'E', Ab: 'A', Bb: 'B' };
		pcs = pcs.map((p) => (p[0] === letter && up[p] ? up[p] : p));
	}
	if ((m = /adds a natural \w+ \(([A-G])\d\)/i.exec(desc))) {
		if (!pcs.includes(m[1])) pcs.push(m[1]);
	}
	const order = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
	pcs = uniq(pcs).sort((a, b) => order.indexOf(a) - order.indexOf(b));
	const toNote = (pc, o) => `${pc}${o}`;
	const arohana = [...pcs.map((p) => toNote(p, 4)), 'C5'];
	return {
		...dna,
		arohana,
		avarohana: [...arohana].reverse(),
		vadi: mutation.vadi || dna.vadi,
		tempo: mutation.tempo || dna.tempo,
		playStyle: mutation.playStyle || dna.playStyle,
		octaveShift: mutation.octaveShift || 0
	};
}
function uniq(a) { return [...new Set(a)]; }

const TEMPO = { slow: 0.95, 'slow-medium': 0.78, medium: 0.6, 'medium-fast': 0.46, fast: 0.34 };

/**
 * Builds an alap-like phrase: settle on Sa, dip into the lower octave, climb
 * towards the vadi, touch upper Sa, and return home.
 * @param {any} dna
 * @returns {{midi:number, dur:number, glide?:boolean, grace?:number}[]}
 */
export function composePhrase(dna, { length = 18 } = {}) {
	const shift = (dna.octaveShift || 0) * 12;
	const scale = uniq((dna.arohana || []).map((n) => parseNote(n)?.midi).filter((x) => x != null)).sort((a, b) => a - b);
	if (scale.length < 3) return [];
	const sa = scale[0];
	const upperSa = sa + 12;
	const full = uniq([...scale.filter((m) => m >= sa + 7).map((m) => m - 12), ...scale, upperSa, ...scale.slice(1, 3).map((m) => m + 12)]).sort((a, b) => a - b);
	const vadi = parseNote(dna.vadi || 'C4')?.midi ?? sa;
	const samvadi = parseNote(dna.samvadi || 'G4')?.midi ?? sa + 7;
	const base = TEMPO[dna.tempo] ?? 0.7;
	const style = dna.playStyle || 'gliding';
	const glideP = style === 'gliding' ? 0.35 : style === 'heavy-slides' ? 0.6 : style === 'meditative' ? 0.25 : 0.1;

	// waypoint contour
	const vIdx = (m) => full.reduce((bi, x, i) => (Math.abs(x - m) < Math.abs(full[bi] - m) ? i : bi), 0);
	const iSa = vIdx(sa), iLow = Math.max(0, iSa - 2), iV = vIdx(vadi), iTop = vIdx(upperSa);
	const way = [iSa, iLow, iSa, Math.max(iSa + 1, iV - 1), iV, vIdx(samvadi), iV, iTop, iV, iSa + 1, iSa];
	const out = [];
	let cur = iSa;
	out.push({ midi: full[cur], dur: base * 2.2 });
	for (const target of way.slice(1)) {
		let guard = 0;
		while (cur !== target && guard++ < 12) {
			const dir = Math.sign(target - cur);
			let stepSize = 1;
			if (style === 'hesitant-leaps' && Math.random() < 0.25) stepSize = 2;
			cur = Math.min(full.length - 1, Math.max(0, cur + dir * stepSize));
			if ((dir > 0 && cur > target) || (dir < 0 && cur < target)) cur = target;
			const m = full[cur];
			const isAnchor = m === vadi || m === samvadi || m % 12 === sa % 12;
			let dur = base * (isAnchor ? 1.6 + Math.random() * 0.8 : 0.7 + Math.random() * 0.5);
			if (style === 'staccato-plucks' || style === 'playful') dur *= 0.7;
			out.push({
				midi: m,
				dur,
				glide: Math.random() < glideP,
				grace: style === 'playful' && Math.random() < 0.35 ? full[Math.min(full.length - 1, cur + 1)] : undefined
			});
		}
	}
	if (out.length > length * 1.6) out.splice(length, out.length - length - 2);
	out[out.length - 1].dur = base * 3;
	return out.map((n) => ({ ...n, midi: n.midi + shift }));
}

let phraseToken = 0;
/** @type {GainNode | null} */
let phraseBus = null;
/**
 * Plays a generated phrase on the given voice. Returns total duration (s).
 * @param {any} dna @param {'pluck'|'flute'} voice
 */
export function playPhrase(dna, voice = 'pluck', { length } = {}) {
	ensureAudio();
	cancelPhrase();
	const token = phraseToken;
	const bus = (phraseBus = ctx.createGain());
	bus.connect(synthBus);
	const notes = composePhrase(dna, { length });
	let t = ctx.currentTime + 0.08;
	notes.forEach((n, i) => {
		const next = notes[i + 1];
		if (voice === 'flute') {
			const prev = notes[i - 1];
			flute(n.midi, t, { bus, token, dur: n.dur * 0.98, glideFrom: n.glide && prev ? prev.midi : undefined, glideTime: Math.min(0.25, n.dur * 0.4) });
		} else {
			if (n.grace != null) pluck(n.grace, t - 0.07, { bus, token, dur: 0.1, gain: 0.25 });
			pluck(n.midi, t, {
				bus, token,
				dur: n.dur,
				glideTo: next && n.glide ? next.midi : undefined,
				glideTime: Math.min(0.35, n.dur * 0.45),
				gain: 0.55
			});
		}
		t += n.dur;
	});
	return t - ctx.currentTime;
}
export function cancelPhrase() {
	phraseToken++;
	if (!ctx || !phraseBus) return;
	const b = phraseBus;
	phraseBus = null;
	b.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
	setTimeout(() => b.disconnect(), 400);
}

/** One note, for the swara keyboard. */
export function playSwara(midi, voice = 'pluck') {
	ensureAudio();
	const t = ctx.currentTime + 0.01;
	if (voice === 'flute') flute(midi, t, { dur: 0.9 });
	else pluck(midi, t, { dur: 1.8, gain: 0.6 });
}

/** Plays the scale up (arohana) and down (avarohana). */
export function playScale(dna, voice = 'pluck') {
	ensureAudio();
	cancelPhrase();
	const token = phraseToken;
	const bus = (phraseBus = ctx.createGain());
	bus.connect(synthBus);
	let t = ctx.currentTime + 0.05;
	const seq = [...dna.arohana, ...dna.avarohana.slice(1)].map((n) => parseNote(n)?.midi).filter((m) => m != null);
	const step = 0.42;
	seq.forEach((m, i) => {
		const last = i === seq.length - 1;
		if (voice === 'flute') flute(m, t, { bus, token, dur: last ? 1.2 : step * 0.95 });
		else pluck(m, t, { bus, token, dur: last ? 2 : step * 1.6, gain: 0.5 });
		t += step;
	});
	return t - ctx.currentTime;
}
