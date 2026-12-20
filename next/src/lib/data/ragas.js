// The archive, consolidated. Family data comes from the original archive's
// per-raga JSON (../../../src/lib/data), enriched with names, hours and palettes.
import bhairav from '../../../../src/lib/data/bhairav.json';
import dipak from '../../../../src/lib/data/dipak.json';
import hindol from '../../../../src/lib/data/hindol.json';
import megh from '../../../../src/lib/data/megh.json';
import sri from '../../../../src/lib/data/sri.json';
import malkauns from '../../../../src/lib/data/malkauns.json';

/** Season wheel, in calendar order starting with spring. */
export const SEASONS = [
	{ id: 'vasanta', name: 'Vasanta', deva: 'वसंत', english: 'Spring', months: 'Mar – Apr', raga: 'hindol', image: 'vasant', audio: 'vasanta',
		symbol: 'Mango blossom · the cuckoo', line: 'The king of seasons. Mango trees flower, the koel calls, and everything leans towards play.' },
	{ id: 'grishma', name: 'Grishma', deva: 'ग्रीष्म', english: 'Summer', months: 'May – Jun', raga: 'dipak', image: 'grishma', audio: 'grishma',
		symbol: 'The blazing sun · the thirsty gazelle', line: 'Heat shimmers over parched earth. Gazelles chase mirages; lamps burn long into the evening.' },
	{ id: 'varsha', name: 'Varsha', deva: 'वर्षा', english: 'Monsoon', months: 'Jul – Aug', raga: 'megh', image: 'varsha', audio: 'varsha',
		symbol: 'Thunderclouds · the dancing peacock', line: 'The clouds arrive. Peacocks dance, lightning stitches the sky, and separated lovers ache.' },
	{ id: 'sharad', name: 'Sharad', deva: 'शरद', english: 'Autumn', months: 'Sep – Oct', raga: 'sri', image: 'sharad', audio: 'sharad',
		symbol: 'The full moon · white lotus', line: 'Washed skies, the brightest moon of the year, and still water crowded with lotuses.' },
	{ id: 'hemant', name: 'Hemant', deva: 'हेमंत', english: 'Early winter', months: 'Nov – Dec', raga: 'malkauns', image: 'hemant', audio: 'hemant',
		symbol: 'Ripened grain · sugarcane', line: 'Harvest gold and a pleasant chill. Long nights invite the deepest, most inward music.' },
	{ id: 'shishira', name: 'Shishira', deva: 'शिशिर', english: 'Late winter', months: 'Jan – Feb', raga: 'bhairav', image: 'shishir', audio: 'shishira',
		symbol: 'Frost · the bare branch', line: 'Mist and stillness. Nature turns inward and waits, like an ascetic, for the dawn.' }
];

/** Note name → sargam syllable (Sa = C). */
export const SWARA = {
	C: { s: 'Sa', d: 'सा' }, Db: { s: 're', d: 'रे॒', komal: true }, D: { s: 'Re', d: 'रे' },
	Eb: { s: 'ga', d: 'ग॒', komal: true }, E: { s: 'Ga', d: 'ग' }, F: { s: 'Ma', d: 'म' },
	'F#': { s: 'Ma\u2032', d: 'म॑', tivra: true }, G: { s: 'Pa', d: 'प' }, Ab: { s: 'dha', d: 'ध॒', komal: true },
	A: { s: 'Dha', d: 'ध' }, Bb: { s: 'ni', d: 'नि॒', komal: true }, B: { s: 'Ni', d: 'नि' }
};

const SEMI = { C: 0, Db: 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };

/** @param {string} note e.g. "Db4" */
export function parseNote(note) {
	const m = /^([A-G](?:#|b)?)(\d)$/.exec(note);
	if (!m) return null;
	return { pc: m[1], octave: +m[2], midi: (+m[2] + 1) * 12 + SEMI[m[1]] };
}

/** @param {string} note */
export function swaraOf(note) {
	const p = parseNote(note);
	if (!p) return { s: note, d: note };
	const sw = SWARA[p.pc];
	return { ...sw, upper: p.octave >= 5, note };
}

// Editorial layer: everything the JSON doesn't say.
const EXTRA = {
	bhairav: {
		deva: 'भैरव', epithet: 'The Lord of Dawn', hour: 6, hourLabel: 'Dawn · first prahar of the day', rasa: 'Shanta — peace, devotion',
		palette: { bg: '#f1e4dc', paper: '#fbf4ef', ink: '#2b1d1a', accent: '#b5523b', glow: '#e9a38f', deep: '#3b2f3d' },
		story: 'Bhairav is Shiva himself as dawn breaks: ash-smeared, crescent moon in his matted hair, the river Ganga falling from his locks. Before the world wakes, the musicians sit with him. His komal re and komal dha press down on the scale the way the first light presses on sleeping eyes.',
		look: 'Look for the pale figure enthroned inside the pavilion, attendants on either side, and the musicians gathered in the lower register.',
		leads: ['sitar', 'flute', 'flute2']
	},
	dipak: {
		deva: 'दीपक', epithet: 'The Raga of Lamps', hour: 18, hourLabel: 'Sunset · lamps are lit', rasa: 'Vira & Shringara — fire, passion',
		palette: { bg: '#f6e2cc', paper: '#fdf3e6', ink: '#2c160c', accent: '#c4381f', glow: '#ff9a3d', deep: '#4a1d10' },
		story: 'Dipak is fire. Legend says that when Tansen sang it at Akbar\u2019s court the lamps lit themselves and the singer began to burn, saved only when a young woman sang Megh to bring the rain. Painters show a prince in the heat of summer, surrounded by flame-like lamps and the women of the palace.',
		look: 'Find the lamps. Notice the warm red ground and the courtly scene set in a summer pavilion.',
		leads: ['sitar', 'flute']
	},
	hindol: {
		deva: 'हिंडोल', epithet: 'The Swing of Spring', hour: 23, hourLabel: 'Late night · in the spring garden', rasa: 'Shringara — joy, play, love',
		palette: { bg: '#e3efdd', paper: '#f6fbf1', ink: '#17261a', accent: '#c0472e', glow: '#9ed36a', deep: '#21402c' },
		story: 'Hindola means swing. Krishna and Radha sway on a garlanded swing hung from a tree while the gopis push them higher and the mango trees bloom. Hindol skips Re and Pa entirely, so the melody rocks back and forth like the swing itself.',
		look: 'The swing fills the centre. Its ropes divide the jade-green hill, and the white deer rest below in a meadow of flowers.',
		leads: ['sitar', 'flute']
	},
	megh: {
		deva: 'मेघ', epithet: 'The Cloud', hour: 12, hourLabel: 'Any hour · whenever the clouds gather', rasa: 'Shringara — longing, renewal',
		palette: { bg: '#dfe5ea', paper: '#f3f6f8', ink: '#121a26', accent: '#b8422c', glow: '#6fa3d8', deep: '#1a2a44' },
		story: 'Megh is the monsoon cloud. It was sung to summon rain, and in paintings Krishna dances, dark as a rain cloud, while women play drums and cymbals around him. The scale is pentatonic and open. Long slides between Re and Pa feel like heavy air before a downpour.',
		look: 'Above the dancers, the indigo storm rolls in, edged with lightning. Under the tree, a crane flies against the clouds.',
		leads: ['sitar', 'flute']
	},
	sri: {
		deva: 'श्री', epithet: 'The Royal Evening', hour: 19, hourLabel: 'Dusk · the hour of the king', rasa: 'Vira & Shanta — majesty, grandeur',
		palette: { bg: '#f3e8cf', paper: '#fcf6e8', ink: '#24190a', accent: '#b83c22', glow: '#e3b43c', deep: '#3d2c0d' },
		story: 'Sri (Shri, \u201cradiance\u201d or \u201cfortune\u201d) is a king at dusk. He sits on a terrace listening to music, a lotus or a flower in his hand. The raga is grave and expansive, and it leaps without hurry between komal re and Pa, like a ruler who never needs to raise his voice.',
		look: 'The king is seated on a carpet, and musicians perform before him. Courtiers fill the right half under the tasselled canopy.',
		leads: ['sitar', 'flute']
	},
	malkauns: {
		deva: 'मालकौंस', epithet: 'The Midnight Court', hour: 1, hourLabel: 'Midnight · the deepest prahar', rasa: 'Shanta & Shringara — depth, love',
		palette: { bg: '#1b1f33', paper: '#252a42', ink: '#efe6d2', accent: '#e06a4b', glow: '#9aa7ff', deep: '#0d1020', dark: true },
		story: 'Malkauns belongs to midnight. Painters often show a lord holding court long after dark, with fly-whisks and lamplight around him. It has five notes, no Re and no Pa, and so it hovers with no firm floor beneath it. Musicians say it can calm even ghosts.',
		look: 'A nobleman enthroned under a canopy, flanked by women with fly-whisks; the jade lawn opens out to the white palace beyond.',
		leads: ['sitar', 'flute']
	},
	todi: {
		deva: 'तोड़ी', epithet: 'The Charmer of Deer', hour: 10, hourLabel: 'Late morning', rasa: 'Karuna & Shringara — tenderness, longing',
		palette: { bg: '#ece6d8', paper: '#f8f4ea', ink: '#211b12', accent: '#b5442b', glow: '#d7b56c', deep: '#3a3022' },
		story: 'Todi is a solitary woman in a grove playing the veena. The music is so tender that the wild deer leave the forest to listen. In this archive she is a wife of Dipak, and her flattened second and third notes give the scale its ache.',
		look: 'The blackbuck turns toward her, hypnotised. Look at the blossoming bare tree, and the space this painter leaves around the figures.',
		leads: []
	}
};

/** @param {any} node @param {string[]} path */
function shapeFamily(node, path = []) {
	return (node.children || []).map((c) => ({
		name: c.name,
		type: /ragini/i.test(c.type) ? 'ragini' : 'putra',
		description: c.description || '',
		mutation: c.musicalMutation || null,
		hasPainting: !!c.image,
		children: shapeFamily(c, [...path, c.name])
	}));
}

/**
 * @param {string} id
 * @param {any} json
 */
function build(id, json) {
	const x = EXTRA[id];
	const season = SEASONS.find((s) => s.raga === id);
	const painting = id === 'todi' ? 'todi-ragini' : `${id}-main`;
	return {
		id,
		name: json.name,
		...x,
		season,
		description: json.description,
		time: json.time,
		dna: json.musicalDNA,
		painting,
		caption: json.image?.[0]?.txt || `${json.name} painting.`,
		family: shapeFamily(json)
	};
}

const todiJson = dipak.children.find((c) => c.name === 'Todi');
const todi = build('todi', {
	name: 'Todi',
	description: todiJson.description,
	time: 'Late morning',
	image: todiJson.image,
	musicalDNA: {
		arohana: ['C4', 'Db4', 'Eb4', 'F#4', 'G4', 'Ab4', 'B4', 'C5'],
		avarohana: ['C5', 'B4', 'Ab4', 'G4', 'F#4', 'Eb4', 'Db4', 'C4'],
		vadi: 'Eb4', samvadi: 'Ab4', tempo: 'slow', playStyle: 'gliding'
	},
	children: todiJson.children
});
todi.parent = 'dipak';
todi.season = SEASONS.find((s) => s.id === 'grishma');

/** Six parent ragas in seasonal order, then Todi. */
export const RAGAS = [
	build('hindol', hindol),
	build('dipak', dipak),
	build('megh', megh),
	build('sri', sri),
	build('malkauns', malkauns),
	build('bhairav', bhairav),
	todi
];
export const PARENTS = RAGAS.filter((r) => !r.parent);
/** @param {string} id */
export const ragaById = (id) => RAGAS.find((r) => r.id === id);

/** Season from the calendar month (the same Ritu mapping the original archive uses). */
export function seasonForDate(d = new Date()) {
	const m = d.getMonth();
	const idx = m >= 2 && m <= 3 ? 0 : m <= 5 && m >= 4 ? 1 : m >= 6 && m <= 7 ? 2 : m >= 8 && m <= 9 ? 3 : m >= 10 ? 4 : 5;
	return SEASONS[idx];
}

/** The eight prahars of the Hindustani day, each three hours long, starting at 6am. */
export const PRAHARS = [
	{ start: 6, name: 'Pratah', deva: 'प्रातः', en: 'Morning' },
	{ start: 9, name: 'Purvahna', deva: 'पूर्वाह्न', en: 'Forenoon' },
	{ start: 12, name: 'Madhyahna', deva: 'मध्याह्न', en: 'Midday' },
	{ start: 15, name: 'Aparahna', deva: 'अपराह्न', en: 'Afternoon' },
	{ start: 18, name: 'Sayam', deva: 'सायं', en: 'Evening' },
	{ start: 21, name: 'Pradosh', deva: 'प्रदोष', en: 'Night' },
	{ start: 0, name: 'Nishith', deva: 'निशीथ', en: 'Midnight' },
	{ start: 3, name: 'Usha', deva: 'उषा', en: 'Before dawn' }
];
/** @param {number} hour */
export function praharFor(hour) {
	return PRAHARS.find((p) => hour >= p.start && hour < p.start + 3) || PRAHARS[0];
}

/** The parent raga whose hour is nearest to `hour`. */
export function ragaForHour(hour) {
	let best = PARENTS[0], bestD = 99;
	for (const r of PARENTS) {
		if (r.id === 'megh') continue;
		const d = Math.min(Math.abs(r.hour - hour), 24 - Math.abs(r.hour - hour));
		if (d < bestD) { bestD = d; best = r; }
	}
	return best;
}
