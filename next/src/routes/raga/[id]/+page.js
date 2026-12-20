import { error } from '@sveltejs/kit';
import { RAGAS, ragaById } from '$lib/data/ragas.js';

export const entries = () => RAGAS.map((r) => ({ id: r.id }));

export function load({ params }) {
	const raga = ragaById(params.id);
	if (!raga) error(404, 'No such raga in this garland');
	return { id: raga.id };
}
