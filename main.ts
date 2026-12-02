// Starfall Defender - make.fun hand-in program (Node 22, standard library only).
//
// Running this file delivers the entry: it copies the static browser game in
// game/ and the maker's screenshots in screenshots/ into the output folder,
// then asks the vendored make.fun library to summarise that folder into
// dossier.json, the document the competition's judge reads.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// MAKEFUN_OUTPUT_DIR only stands in for /output on a developer machine; the
// grader runs the program with /output as the destination.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const entryDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps mirror the competition's gate so a local run refuses anything the
// scorer would refuse: at most 4 screenshots of 256 KiB each, a game tree of
// at most 993 entries / 48 MiB with no path over 1000 bytes, and a dossier
// text section of at most 163,840 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function deliver(): void {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(entryDir, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shotsDir = join(entryDir, 'screenshots');
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
  }
  const dossier = buildDossier(outputDir, caps);
  const dossierPath = join(outputDir, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  const gameFiles = countFiles(join(outputDir, 'game'));
  const shotFiles = readdirSync(join(outputDir, 'screenshots')).length;
  const dossierBytes = statSync(dossierPath).size;
  console.log(
    `starfall defender: delivered ${gameFiles} game files and ${shotFiles} screenshots ` +
    `to ${outputDir}, with a ${dossierBytes} byte dossier.json`,
  );
}

// A quick delivered-file counter for the run summary above: the dossier
// gate cares about the same tree, so the number printed is the number the
// judge's copy holds.
function countFiles(dir: string): number {
  let total = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    total += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return total;
}

try {
  deliver();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`starfall defender: the entry does not pass the dossier gate: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
