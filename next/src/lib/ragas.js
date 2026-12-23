// Names, descriptions and instrument pairings all come from the original site (../src).
import hindol from '../../../src/lib/data/hindol.json';
import dipak from '../../../src/lib/data/dipak.json';
import megh from '../../../src/lib/data/megh.json';
import sri from '../../../src/lib/data/sri.json';
import malkauns from '../../../src/lib/data/malkauns.json';
import bhairav from '../../../src/lib/data/bhairav.json';

/**
 * `focus` keeps the figure in frame when the season painting is cropped on a phone.
 * `level` evens out loudness between recordings, so switching never jumps in volume.
 * `bloom` is the raga's lotus colour, `light` the colour the room turns while it plays.
 */
const list = [
	{ json: hindol, bloom: '#f06ab6', light: '#cfe59a', season: 'Vasanta', english: 'spring', image: 'vasant', focus: '36%', level: { sitar: 0.9, flute: 0.52 } },
	{ json: dipak, bloom: '#ff8a1f', light: '#e8883a', season: 'Grishma', english: 'summer', image: 'grishma', focus: '56%', level: { sitar: 0.68, flute: 0.54 } },
	{ json: megh, bloom: '#4aa3ff', light: '#5b7fb4', season: 'Varsha', english: 'the monsoon', image: 'varsha', focus: '51%', level: { sitar: 0.93, flute: 0.78 } },
	{ json: sri, bloom: '#fff3d6', light: '#e3a94c', season: 'Sharad', english: 'autumn', image: 'sharad', focus: '42%', level: { sitar: 0.54, flute: 0.66 }, drum: 'pakhawaj' },
	{ json: malkauns, bloom: '#d3243c', light: '#5457a6', season: 'Hemant', english: 'early winter', image: 'hemant', focus: '40%', level: { sitar: 0.68, flute: 1.2 } },
	{ json: bhairav, bloom: '#f1f1ec', light: '#8f97c4', season: 'Shishira', english: 'late winter', image: 'shishir', focus: '50%', level: { sitar: 1, flute: 0.52, flute2: 0.7 } }
];

const NOTES = /** @type {Record<string, string>} */ ({
	C: 'Sa', Db: 'komal Re', D: 'Re', Eb: 'komal Ga', E: 'Ga', F: 'Ma', 'F#': 'tivra Ma', G: 'Pa', Ab: 'komal Dha', A: 'Dha', Bb: 'komal Ni', B: 'Ni'
});
const TIMES = /** @type {Record<string, string>} */ ({ Midnight: 'at midnight', Evening: 'in the evening', Dawn: 'at dawn', 'Any Time': 'at any time' });
const sargam = (/** @type {string} */ note) => NOTES[note.replace(/\d/, '')];
/** The archive's note on how a melody differs from its parent, without the keyboard note names. @param {any} node */
const change = (node) => {
	const m = node.musicalMutation;
	if (!m) return '';
	if (m.description) return m.description.replace(/ \([A-G][b#]?\d\)/g, '').replace(/\.?$/, '.');
	return m.tempo ? `Its pace is ${m.tempo}.` : '';
};

/**
 * Stories the original data lacks, from how museums describe these raginis' paintings.
 * Aslekhi is left out on purpose: old lists name her, but no description of her turned up.
 */
const STORIES = /** @type {Record<string, string>} */ ({
	// metmuseum.org/art/collection/search/37857, harvardartmuseums.org/collections/object/216271
	Bhairavi: 'A young woman worshipping Shiva at a shrine by a lotus pond, offering flowers and singing hymns.',
	// umma.umich.edu/objects/bilaval-ragini-1980-2-244
	Bilawali: 'A woman putting on her jewels before a mirror in the early morning, preparing to meet her lover.',
	// collections.lacma.org/object/98455
	Punyaki: 'A charitable woman pouring consecrated water over the hands of an ascetic.',
	// collections.vam.ac.uk/item/O433205, artsandculture.google.com/asset/bangla-ragini/owHspEH6_f1xhg
	Bangali: 'A woman living as an ascetic, seated by her hermitage with a pet cheetah.'
});

export const RAGAS = list.map(({ json, drum = 'tabla', ...rest }) => ({
	id: json.name.toLowerCase(),
	name: json.name,
	description: json.description,
	time: TIMES[json.time],
	notes: json.musicalDNA.arohana.slice(0, -1).map(sargam).join(', '),
	vadi: sargam(json.musicalDNA.vadi),
	/** The raga's five raginis, each with its sons, the ragaputras. */
	raginis: json.children.map((/** @type {any} */ c) => ({
		name: /** @type {string} */ (c.name),
		story: /** @type {string} */ (c.description ?? STORIES[c.name] ?? ''),
		change: change(c),
		sons: (c.children ?? []).map((/** @type {any} */ s) => ({ name: /** @type {string} */ (s.name), change: change(s) }))
	})),
	drum,
	...rest
}));

/** @param {string | null | undefined} id */
export const ragaById = (id) => RAGAS.find((r) => r.id === id);

/** Same month-to-season mapping as the original site. */
export function ragaForToday(d = new Date()) {
	const m = d.getMonth();
	return RAGAS[m < 2 ? 5 : Math.floor((m - 2) / 2)];
}
