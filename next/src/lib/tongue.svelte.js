// The site in nine languages, the same choice the original site offers. English is the key:
// each file in ./tongues maps the English words to that language, so a missing line stays English.

/** @typedef {Record<string, string>} Words */
export const TONGUES = [
	['en', 'English'], ['hi', 'हिन्दी'], ['sa', 'संस्कृतम्'], ['bn', 'বাংলা'], ['ta', 'தமிழ்'],
	['uk', 'Українська'], ['ru', 'Русский'], ['fr', 'Français'], ['es', 'Español']
];
const files = /** @type {Record<string, () => Promise<Words>>} */ (import.meta.glob('./tongues/*.json', { import: 'default' }));

let code = $state('en');
let words = $state.raw(/** @type {Words} */ ({}));
export const tongue = { get code() { return code; } };

/** @param {string} to */
export async function speak(to) {
	words = to === 'en' ? {} : await files[`./tongues/${to}.json`]();
	code = to;
	document.documentElement.lang = to;
	try { localStorage.setItem('ragamala-tongue', to); } catch { /* private window */ }
}

/** Picks up the language chosen on an earlier visit. */
export async function recall() {
	try {
		const last = localStorage.getItem('ragamala-tongue');
		if (last && TONGUES.some(([c]) => c === last)) await speak(last);
	} catch { /* stays English */ }
	document.documentElement.classList.remove('waiting');
}

/** `{name}` in the text is filled from `parts`, itself translated. @param {string} text @param {Record<string, string>} [parts] @returns {string} */
export const t = (text, parts) => (words[text] ?? text).replace(/\{(\w+)\}/g, (all, k) => (parts?.[k] === undefined ? all : t(parts[k])));

/** "a, b and c", as this language writes it. @param {string[]} items */
export const list = (items) => new Intl.ListFormat([code, 'hi']).format(items);
