// Golden Hour Angler — hand-in program.
//
// `node main.ts` (Node 22.18+, nothing to install) stages the playable
// game and its screenshots into an output folder, then lets the vendored
// make.fun library describe that staging area as dossier.json. The scorer
// reruns this file from an unknown working directory and expects the same
// dossier bytes twice, so this program copies faithfully and delegates
// every judgement call to the library.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Anchor everything to this file's own folder. The grader starts the
// program from `/`, where a bare relative 'game' would resolve to /game
// and crash — the exact failure this anchoring exists to prevent.
const here = dirname(fileURLToPath(import.meta.url));

// MAKEFUN_OUTPUT_DIR is where the staged entry belongs. The grader passes
// an absolute path, honoured as-is; a relative value (or a plain local
// run) resolves against this folder, never the caller's cwd, so the
// staging area is identical however the process was launched.
const requested = process.env.MAKEFUN_OUTPUT_DIR;
const staging = requested
  ? isAbsolute(requested)
    ? requested
    : resolve(here, requested)
  : join(here, 'out');

// The entry is exactly two trees: the static game and its screenshots,
// copied byte for byte.
function stageEntry(): void {
  mkdirSync(staging, { recursive: true });
  for (const tree of ['game', 'screenshots']) {
    cpSync(join(here, tree), join(staging, tree), { recursive: true });
  }
}

// The competition gate's own limits, handed to the library so a local run
// refuses precisely what the scorer would: dossier text capped at
// 160 KiB, at most four screenshots of 256 KiB, game tree in budget.
const gateLimits = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
};

stageEntry();
const dossier = buildDossier(staging, gateLimits);
writeFileSync(join(staging, 'dossier.json'), dossier);
console.log(`golden-hour-angler: staged game + screenshots in ${staging}`);
console.log(`golden-hour-angler: dossier.json written (${dossier.length} bytes)`);
