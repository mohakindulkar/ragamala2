# Rāgamālā, redesigned

One path, three screens. The original site in the repository root is unchanged.

1. **Home** (`/`): turn the season wheel, then go through its middle. Each season belongs to one raga.
2. **Music room** (`/room/?raga=megh`): tap the painted sitar or flute to hear that raga. The room takes on its light and weather, and a vine blooms with its five raginis. "Family tree" unrolls the whole garland: all six ragas, their raginis and ragaputras, with the archive's stories and notes (`src/lib/Family.svelte`). The arrows change the raga.
3. **Scan** (`/scan/?raga=megh`): open the page on a phone and point it at the painting to see it move.

Movement in the room follows the loudness of the recording. `src/lib/Weather.svelte` draws the seasons, `Vine.svelte` the
flowers and `Wheel.svelte` the season wheel. All of it stops for visitors who ask for reduced motion.

The language button (`src/lib/Tongue.svelte`) offers the original site's nine languages. The translations are in
`src/lib/tongues`, one file per language, with the English text as the key; change a line there to correct it. They were
written by an AI and have not been read by native speakers. A line that is missing shows in English.

All sound is the archive's own recordings (`src/lib/sound.svelte.js` only plays and fades them).
Raga names and descriptions are read from `../src/lib/data`; the rest of the settings are in `src/lib/ragas.js`.

```bash
npm ci --ignore-scripts
npm run dev
```

`npm run media` rebuilds `static/media` from `../static`. `node scripts/compile-targets.mjs` rebuilds the
scan targets; its painting order must match `src/lib/ragas.js`.
