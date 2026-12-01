// Bloomstead — the make.fun hand-in entrypoint (Node 22, standard library
// only). It copies this repository's game/ and screenshots/ beside this file
// into the hand-in directory (/output, or $MAKEFUN_OUTPUT_DIR outside the
// grader) and writes /output/dossier.json with the vendored make.fun
// library's buildDossier. Running it twice writes identical bytes.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// Anchor on this file's own directory, never on the working directory: the
// grader may run the program from anywhere.
const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for this bounty: only text_max_bytes shapes the
// dossier's bytes; the others refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function walk(dir: string, base: string, acc: string[]): string[] {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = base ? `${base}/${name}` : name;
    if (statSync(full).isDirectory()) walk(full, rel, acc);
    else acc.push(rel);
  }
  return acc;
}

// My own refusal report: every cap the hand-in breaks, one line each, so a
// local run shows the whole list instead of buildDossier's first refusal.
function listRefusals(root: string): string[] {
  const problems: string[] = [];
  const gameDir = join(root, 'game');
  const shotsDir = join(root, 'screenshots');
  if (!existsSync(gameDir)) return ['dossier: game/ is missing'];
  const files = walk(gameDir, '', []);
  if (files.length > (caps.game_max_files ?? Infinity)) {
    problems.push(`dossier cap: game/ holds ${files.length} entries, over ${caps.game_max_files}`);
  }
  let bytes = 0;
  for (const f of files) {
    const size = statSync(join(gameDir, f)).size;
    bytes += size;
    if (Buffer.byteLength(f, 'utf8') > (caps.game_path_max_bytes ?? Infinity)) {
      problems.push(`dossier cap: game/${f} path is over ${caps.game_path_max_bytes} bytes`);
    }
  }
  if (bytes > (caps.game_max_bytes ?? Infinity)) {
    problems.push(`dossier cap: game/ is ${bytes} bytes, over ${caps.game_max_bytes}`);
  }
  if (!existsSync(join(gameDir, 'index.html'))) problems.push('dossier: game/index.html is missing');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
    if (shots.length > (caps.screenshots?.max ?? Infinity)) {
      problems.push(`dossier cap: ${shots.length} screenshots, over ${caps.screenshots?.max}`);
    }
    for (const s of shots) {
      const size = statSync(join(shotsDir, s)).size;
      if (size > (caps.screenshots?.max_bytes ?? Infinity)) {
        problems.push(`dossier cap: screenshots/${s} is ${size} bytes, over ${caps.screenshots?.max_bytes}`);
      }
      const magic = readFileSync(join(shotsDir, s)).subarray(0, 8);
      const isJpeg = magic[0] === 0xff && magic[1] === 0xd8 && magic[2] === 0xff;
      const isPng = magic[0] === 0x89 && magic[1] === 0x50 && magic[2] === 0x4e && magic[3] === 0x47;
      if (!isJpeg && !isPng) problems.push(`dossier: screenshots/${s} is not a whole JPEG or PNG`);
    }
  }
  return problems;
}

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const found = listRefusals(outDir);
  console.error(found.length > 0 ? found.join('\n') : err.message);
  process.exitCode = 1;
}
