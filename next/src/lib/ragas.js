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
 */
const list = [
	{ json: hindol, season: 'Vasanta', english: 'spring', image: 'vasant', focus: '36%', level: { sitar: 0.9, flute: 0.52 } },
	{ json: dipak, season: 'Grishma', english: 'summer', image: 'grishma', focus: '56%', level: { sitar: 0.68, flute: 0.54 } },
	{ json: megh, season: 'Varsha', english: 'the monsoon', image: 'varsha', focus: '51%', level: { sitar: 0.93, flute: 0.78 } },
	{ json: sri, season: 'Sharad', english: 'autumn', image: 'sharad', focus: '42%', level: { sitar: 0.54, flute: 0.66 }, drum: 'pakhawaj' },
	{ json: malkauns, season: 'Hemant', english: 'early winter', image: 'hemant', focus: '40%', level: { sitar: 0.68, flute: 1.2 } },
	{ json: bhairav, season: 'Shishira', english: 'late winter', image: 'shishir', focus: '50%', level: { sitar: 1, flute: 0.52, flute2: 0.7 } }
];

export const RAGAS = list.map(({ json, drum = 'tabla', ...rest }) => ({
	id: json.name.toLowerCase(),
	name: json.name,
	description: json.description,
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
