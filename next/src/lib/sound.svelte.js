// Plays the archive's own recordings, the way the original site does: one looping
// recording at a time through a gain node for fades. Nothing here is synthesised.
import { base } from '$app/paths';
import { ragaById } from './ragas.js';

export const media = (/** @type {string} */ p) => `${base}/media/${p}`;

export const sound = $state({
	/** What is sounding: a raga id, or null. */
	raga: /** @type {string | null} */ (null),
	lead: /** @type {'sitar' | 'flute'} */ ('sitar'),
	/** Instruments heard in the current recording. */
	ensemble: /** @type {string[]} */ ([]),
	/** Season whose ambience is playing, or null. */
	season: /** @type {string | null} */ (null),
	failed: false
});

/** @type {AudioContext | undefined} */
let ctx;
/** @type {AnalyserNode} */
let analyser;
/** @type {Uint8Array<ArrayBuffer>} */
let wave;

function channel() {
	/** @type {HTMLAudioElement | undefined} */
	let el;
	/** @type {GainNode} */
	let gain;
	let ticket = 0;
	const ramp = (/** @type {number} */ to, /** @type {number} */ secs) => {
		if (!ctx) return;
		const now = ctx.currentTime;
		gain.gain.cancelScheduledValues(now);
		gain.gain.setValueAtTime(gain.gain.value, now);
		gain.gain.linearRampToValueAtTime(to, now + secs);
	};
	return {
		open() {
			if (el || !ctx) return;
			el = new Audio();
			el.loop = true;
			gain = ctx.createGain();
			gain.gain.value = 0;
			ctx.createMediaElementSource(el).connect(gain).connect(analyser);
		},
		/** iOS only lets an element play by itself later if a tap has started it once. */
		async unlock(/** @type {string} */ url) {
			if (!el) return;
			const mine = ++ticket;
			el.src = url;
			await el.play().catch(() => {});
			if (mine === ticket) el.pause();
		},
		async play(/** @type {string} */ url, /** @type {number} */ level, /** @type {number} */ fade) {
			if (!el) return;
			ticket++;
			gain.gain.cancelScheduledValues(0);
			gain.gain.value = 0;
			if (!el.src.endsWith(url)) el.src = url;
			await el.play();
			ramp(level, fade);
		},
		stop(/** @type {number} */ fade) {
			if (!el || el.paused) return;
			const mine = ++ticket;
			ramp(0, fade);
			setTimeout(() => mine === ticket && el?.pause(), fade * 1000 + 60);
		}
	};
}
const music = channel();
const ambience = channel();

/** Must run inside a tap. */
function open() {
	if (!ctx) {
		ctx = new AudioContext();
		analyser = ctx.createAnalyser();
		analyser.fftSize = 512;
		wave = new Uint8Array(analyser.fftSize);
		analyser.connect(ctx.destination);
		music.open();
		ambience.open();
	}
	if (ctx.state !== 'running') ctx.resume();
}

const trackUrl = (/** @type {string} */ id, /** @type {string} */ take) => media(`audio/${id}${take === 'sitar' ? '' : take}.mp3`);

/** @param {string} id @param {'sitar' | 'flute'} lead */
export async function play(id, lead = sound.lead) {
	const raga = ragaById(id);
	if (!raga) return;
	open();
	// Bhairav has two flute recordings; the second is played with the pakhawaj.
	const take = lead === 'flute' && id === 'bhairav' && Math.random() > 0.5 ? 'flute2' : lead;
	stopSeason();
	Object.assign(sound, {
		raga: id,
		lead,
		ensemble: [lead, 'tanpura', take === 'flute2' ? 'pakhawaj' : raga.drum],
		failed: false
	});
	try {
		await music.play(trackUrl(id, take), /** @type {Record<string, number>} */ (raga.level)[take], 1.2);
	} catch (e) {
		// A newer tap replacing this one is not a failure.
		if (/** @type {Error} */ (e).name === 'AbortError') return;
		console.error(e);
		stop();
		sound.failed = true;
	}
}

export function stop() {
	music.stop(0.8);
	sound.raga = null;
	sound.ensemble = [];
}

/** Call from a tap when the music will start later without one (the camera lens). */
export function prepare(/** @type {string} */ id) {
	open();
	return music.unlock(trackUrl(id, 'sitar'));
}

/** @param {string} season */
export async function playSeason(season) {
	open();
	sound.season = season;
	try {
		await ambience.play(media(`audio/season-${season.toLowerCase()}.mp3`), 0.9, 2);
	} catch (e) {
		if (/** @type {Error} */ (e).name !== 'AbortError') sound.season = null;
	}
}

export function stopSeason() {
	ambience.stop(1.5);
	sound.season = null;
}

/** Loudness right now, 0 to 1. */
export function loudness() {
	if (!analyser) return 0;
	analyser.getByteTimeDomainData(wave);
	let sum = 0;
	for (const v of wave) sum += ((v - 128) / 128) ** 2;
	return Math.min(1, Math.sqrt(sum / wave.length) * 4);
}
