// Global "what is sounding" state, shared by every page and the now-playing bar.
import { base } from '$app/paths';
import * as engine from './engine.js';
import { ragaById } from '$lib/data/ragas.js';

export const player = $state({
	/** @type {null | {ragaId:string, title:string, subtitle:string, kind:'recording'|'alap'|'season'|'scale'}} */
	current: null,
	playing: false,
	drone: false,
	/** @type {null | 'tabla' | 'pakhawaj'} */
	percussion: null,
	bpm: 72,
	lead: 'sitar',
	/** pitch class of the last sounded swara, for live highlighting */
	lastPc: /** @type {string|null} */ (null),
	noteSeq: 0,
	beat: -1
});

export const media = (p) => `${base}/media/${p}`;

/** URL of a recorded lead for a raga. */
export function trackUrl(ragaId, lead = 'sitar') {
	const suffix = lead === 'flute' ? 'flute' : lead === 'flute2' ? 'flute2' : '';
	return media(`audio/${ragaId}${suffix}.mp3`);
}

let phraseTimer = null;
if (typeof window !== 'undefined') {
	engine.onNote((e) => { player.lastPc = e.pc; player.noteSeq++; });
	engine.onBeat((e) => (player.beat = e.beat));
}

/** @param {string} ragaId @param {string} [lead] */
export async function playRecording(ragaId, lead = player.lead) {
	const r = ragaById(ragaId);
	if (!r) return;
	engine.cancelPhrase();
	clearTimeout(phraseTimer);
	if (!r.leads.length) return playAlap(r.dna, { ragaId, title: r.name, subtitle: 'generated alap' });
	const chosen = r.leads.includes(lead) ? lead : r.leads[0];
	player.lead = chosen === 'flute2' ? 'flute' : chosen;
	player.current = { ragaId, title: r.name, subtitle: chosen === 'sitar' ? 'sitar recording' : 'bansuri recording', kind: 'recording' };
	player.playing = true;
	engine.tuneDrone(r.dna);
	try {
		await engine.playTrack(trackUrl(ragaId, chosen));
	} catch (err) {
		// e.g. iOS refusing media playback outside a tap: fall back to the live alap
		console.warn('recording blocked, improvising instead', err);
		playAlap(r.dna, { ragaId, title: r.name, subtitle: 'improvised alap', loop: true });
	}
}

/**
 * Improvises an alap in the given DNA (a raga, or a ragini's mutated scale).
 * @param {any} dna
 * @param {{ragaId:string, title:string, subtitle?:string, voice?:'pluck'|'flute', loop?:boolean}} meta
 */
export function playAlap(dna, meta) {
	engine.stopTrack();
	clearTimeout(phraseTimer);
	const voice = meta.voice || 'pluck';
	player.current = { ragaId: meta.ragaId, title: meta.title, subtitle: meta.subtitle || 'improvised alap', kind: 'alap' };
	player.playing = true;
	engine.tuneDrone(dna);
	const go = () => {
		const secs = engine.playPhrase(dna, voice);
		phraseTimer = setTimeout(() => (meta.loop ? go() : (player.playing = false)), secs * 1000 + 600);
	};
	go();
}

/** @param {string} seasonAudio @param {string} title */
export async function playSeason(seasonAudio, title, ragaId) {
	engine.cancelPhrase();
	clearTimeout(phraseTimer);
	player.current = { ragaId, title, subtitle: 'season ambience', kind: 'season' };
	player.playing = true;
	try { await engine.playTrack(media(`audio/season-${seasonAudio}.mp3`)); } catch { player.playing = false; }
}

export function stopAll() {
	engine.stopTrack();
	engine.cancelPhrase();
	clearTimeout(phraseTimer);
	player.playing = false;
}

export function togglePause() {
	const el = engine.currentTrackEl();
	if (player.current?.kind === 'alap') {
		if (player.playing) { engine.cancelPhrase(); clearTimeout(phraseTimer); player.playing = false; }
		else { const r = ragaById(player.current.ragaId); if (r) playAlap(r.dna, { ...player.current, loop: true }); }
		return;
	}
	if (!el) { if (player.current) playRecording(player.current.ragaId); return; }
	if (el.paused) { engine.ensureAudio(); el.play(); player.playing = true; }
	else { el.pause(); player.playing = false; }
}

export function toggleDrone(force) {
	const on = force ?? !player.drone;
	player.drone = on;
	on ? engine.startDrone() : engine.stopDrone();
}

/** @param {null|'tabla'|'pakhawaj'} kind */
export function setPercussion(kind) {
	player.percussion = kind;
	if (!kind) { engine.stopPercussion(); player.beat = -1; return; }
	engine.stopPercussion();
	setTimeout(() => engine.startPercussion(kind, player.bpm), 60);
}
/** @param {number} bpm */
export function setBpm(bpm) { player.bpm = bpm; engine.setTempo(bpm); }
