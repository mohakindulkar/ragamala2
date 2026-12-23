# Rāgamālā, redesigned

One path, three screens. The original site in the repository root is unchanged.

1. **Home** (`/`): choose a season. Each season belongs to one raga.
2. **Music room** (`/room/?raga=megh`): tap the painted sitar or flute to hear that raga. The arrows change the raga.
3. **Scan** (`/scan/?raga=megh`): open the page on a phone and point it at the painting to see it move.

All sound is the archive's own recordings (`src/lib/sound.svelte.js` only plays and fades them).
Raga names and descriptions are read from `../src/lib/data`; the rest of the settings are in `src/lib/ragas.js`.

```bash
npm ci --ignore-scripts
npm run dev
```

`npm run media` rebuilds `static/media` from `../static`. `node scripts/compile-targets.mjs` rebuilds the
scan targets; its painting order must match `src/lib/ragas.js`.
