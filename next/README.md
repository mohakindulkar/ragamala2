# Rāgamālā: Next

A second take on the Ragamala archive, built next to the original (the original
site in the repository root is untouched). Live at **/ragamala2/next/**, beside
the original at **/ragamala2/**.

## What's in it

| Page | What it does |
| --- | --- |
| **Now** `/` | Opens on the raga for the current season and time of day. Includes a living "clock of ragas": the sky across 24 hours, the year's six ritus, and threads tying each raga to its hour and season. |
| **Album** `/album/` | The seven folios. Each painting animates on hover. |
| **Folio** `/raga/[id]/` | Painting with a "bring it to life" video, story, how to look, and sitar or bansuri recordings or a **live improvised alap**. Also an interactive **swara keyboard** with an aroha/avaroha contour (playable from your computer keyboard), the whole family with playable raginis and sons, read-aloud, and an AR QR code. |
| **Garland** `/garland/` | Radial family tree: 6 ragas, 30 raginis, 12 ragaputras. Tap any bead to hear it. |
| **Seasons** `/seasons/` | Six full-screen ritus with crossfading season soundscapes. |
| **Baithak** `/baithak/` | Music room. Tanpura, sitar, bansuri, tabla and pakhawaj all actually play: teentaal or chautaal with a live beat display and tempo (laya) control. |
| **Lens** `/lens/` | Augmented reality. **One** multi-target MindAR file recognises all seven paintings, so you don't have to pick one first. It lays the video over the painting and plays the raga. Includes a "show a painting to scan" mode for a second screen. |

### The sound engine (`src/lib/audio/engine.js`)

Everything except the recorded leads is synthesised in the browser:

- **Plucked strings**: Karplus–Strong, with meend (slides) done as pitch glides.
- **Tanpura**: four-string cycle (Pa/Ma/Ni, Sa, Sa, low Sa) with jawari buzz, retuned to each raga.
- **Bansuri**: breathy sine voice with delayed vibrato.
- **Tabla and pakhawaj**: tuned membranes playing teentaal or chautaal bols.
- **Alap generator**: improvises within a raga's arohana and avarohana, gravitating to the vadi and samvadi, and follows the raga's tempo and play style (gliding, heavy slides, playful grace notes, hesitant leaps).
- **Musical mutations**: each ragini or son's `musicalMutation` in the archive JSON is applied to the parent's scale. That covers structured fields (`flatten`, `vadi`, `tempo`, `octaveShift`, `playStyle`) and the prose too ("Drops the 5th", "Raises the 4th", "Adds a natural 3rd (E4)").

### Data

The family trees are read directly from the original archive's JSON in
`../src/lib/data/`. Edit those files and both sites update. The editorial layer
(Devanagari names, hours, palettes, stories) lives in `src/lib/data/ragas.js`.

### Design language

The design follows the album page. The pigments come from the folios themselves:
vermilion ruled borders, the haldi-yellow inscription band, jade, lapis and cream
wasli paper. Paintings sit on gold-flecked mounts with double *hashiya* rules.
Each raga re-tints the whole site with the colours of its hour, so Malkauns
turns the site midnight lapis and Bhairav turns it dawn rose. Type is set in
Rozha One (display) and Tiro Devanagari Hindi (text and Devanagari).

## Develop

```sh
cd next
npm install --ignore-scripts   # mind-ar pulls node-canvas; scripts aren't needed
npm run dev
```

### Media

`static/media` holds web-sized copies of the archive's media. About 460 MB of
originals become about 55 MB: WebP images, 128 kbps MP3s, and silent H.264 video with
faststart. Regenerate after changing originals in `../static`:

```sh
npm run media                       # needs ffmpeg
node scripts/compile-targets.mjs    # rebuilds media/ar/gallery.mind (needs Playwright's Chromium)
```

If you add a painting, add it to `ORDER` in both `scripts/compile-targets.mjs`
and `src/routes/lens/+page.svelte`.

## Deploy

`.github/workflows/deploy.yml` builds the original site into `docs/`, then
builds this one with `BASE_PATH=/ragamala2/next` and copies it to `docs/next/`.
