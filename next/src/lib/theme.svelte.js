import { ragaById, seasonForDate } from '$lib/data/ragas.js';

/** Which raga tints the page. Pages set this; null = the current season's raga. */
export const theme = $state({ raga: /** @type {string|null} */ (null) });

export function seasonalRagaId() {
	return seasonForDate().raga;
}

/** @param {string|null} id */
export function applyPalette(id) {
	if (typeof document === 'undefined') return;
	const r = ragaById(id || seasonalRagaId());
	if (!r) return;
	const root = document.documentElement;
	const p = r.palette;
	root.style.setProperty('--bg', p.bg);
	root.style.setProperty('--paper', p.paper);
	root.style.setProperty('--ink', p.ink);
	root.style.setProperty('--accent', p.accent);
	root.style.setProperty('--glow', p.glow);
	root.style.setProperty('--deep', p.deep);
	root.dataset.dark = p.dark ? 'true' : 'false';
	document.querySelector('meta[name="theme-color"]')?.setAttribute('content', p.bg);
}
