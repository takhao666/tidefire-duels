// Tidefire Duels — entrypoint for the make.fun "best card game" bounty.
//
// The game itself is the static site under game/ (plain HTML/CSS/ES modules, no build step, no
// network requests): open game/index.html through any static server and play. This program hands
// the entry in: it copies game/ and screenshots/ next to this file into the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR elsewhere) and writes dossier.json there with the
// vendored make.fun library, which summarises the source and embeds the screenshots for judging.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Rules check:  node tools/selftest.mjs && node tools/sim.mjs 60
// Play locally: node serve.ts   (then open the printed localhost address)

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces: at most 4 screenshots of 256 KiB each, a bounded game/ tree,
// and a text budget for the source outline inside the dossier.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Fail loudly here rather than at judging time if the screenshot set is incomplete:
// v2 hands in title, draft, Clash and victory frames (the full loop in four shots).
const shots = existsSync(join(here, 'screenshots'))
  ? readdirSync(join(here, 'screenshots')).filter((name) => /\.(jpe?g|png)$/i.test(name)).sort()
  : [];
if (shots.length !== 4) {
  console.error(`Tidefire Duels: expected 4 screenshots in screenshots/, found ${shots.length}: ${shots.join(', ') || 'none'}`);
  process.exitCode = 1;
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Tidefire Duels: game, ${shots.length} screenshots (${shots.join(', ')}) and dossier.json (${dossier.length} bytes) written to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`Tidefire Duels: dossier refused — ${err.message}`);
  process.exitCode = 1;
}
