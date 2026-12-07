// Sunny Strikers hand-in (Node 22, standard library only): this program copies
// the game/ folder and the screenshots/ folder from beside this file into the
// output directory and writes /output/dossier.json with the vendored make.fun
// library, so the sealed scorer can check the entry and the judge can read it.
//
// Serve the game locally with any static server pointed at game/, then open
// game/index.html in desktop Chrome. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync, chmodSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (from the kit's RULES.txt): game/ holds at most 993
// files and directories and 48 MiB in all, index.html at most 1 MiB, and
// screenshots/ holds at most 4 images of at most 256 KiB each. The dossier
// text itself is capped at 160 KiB by buildDossier.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function setFileModes(root: string): void {
  // Every file this program writes is mode 0644; directories stay as made.
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) setFileModes(path);
    else if (entry.isFile()) chmodSync(path, 0o644);
  }
}

// Fail fast, before any copying, when game/ already breaks a cap the
// scorer would refuse: count entries and bytes in one walk, and refuse any
// path whose UTF-8 length is over the 1,000-byte cap.
function checkGameCaps(gameDir: string): string[] {
  const problems: string[] = [];
  let entries = 0;
  let bytes = 0;
  const stack: string[] = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    for (const entry of readdirSync(rel === '' ? gameDir : join(gameDir, rel), { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      const pathBytes = Buffer.byteLength(path);
      if (pathBytes > caps.game_path_max_bytes) {
        problems.push(`game/${path} is a path of ${pathBytes} bytes (max ${caps.game_path_max_bytes})`);
      }
      const full = join(gameDir, path);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) bytes += statSync(full).size;
      else problems.push(`game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
    }
  }
  if (entries > caps.game_max_files) problems.push(`game/ has ${entries} files and directories (max ${caps.game_max_files})`);
  if (bytes > caps.game_max_bytes) problems.push(`game/'s files come to ${bytes} bytes (max ${caps.game_max_bytes})`);
  return problems;
}

function main(): void {
  const capProblems = checkGameCaps(join(here, 'game'));
  if (capProblems.length > 0) {
    console.error(['main.ts: game/ breaks a scorer cap:', ...capProblems.map((p) => `  ${p}`)].join('\n'));
    process.exitCode = 1;
    return;
  }
  mkdirSync(out, { recursive: true });
  const gameOut = join(out, 'game');
  cpSync(join(here, 'game'), gameOut, { recursive: true });
  const shotsOut = join(out, 'screenshots');
  mkdirSync(shotsOut, { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), shotsOut, { recursive: true });
  }
  setFileModes(gameOut);
  setFileModes(shotsOut);

  const dossierPath = join(out, 'dossier.json');
  try {
    writeFileSync(dossierPath, buildDossier(out, caps));
    chmodSync(dossierPath, 0o644);
  } catch (err) {
    if (!(err instanceof DossierError)) throw err;
    console.error(describeRefusal(out, err));
    process.exitCode = 1;
    return;
  }

  const shotNames = readdirSync(shotsOut)
    .filter((name) => !name.startsWith('.') && statSync(join(shotsOut, name)).isFile())
    .sort();
  const gameFiles = countFiles(gameOut);
  console.log(`Sunny Strikers handed in: ${gameFiles} game files, ${shotNames.length} screenshots (${shotNames.join(', ')}), dossier.json written.`);
}

function countFiles(root: string): number {
  let count = 0;
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    count += 1;
    if (entry.isDirectory()) count += countFiles(join(root, entry.name));
  }
  return count;
}

// ---- refusal reporting: what main.ts prints when buildDossier refuses ----

function describeRefusal(dir: string, err: Error): string {
  const lines: string[] = [`main.ts: no dossier.json written: ${err.message}`];
  const gameDir = join(dir, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    lines.push('  dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    lines.push('  dossier: screenshots/ is missing (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) lines.push('  dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > 4) lines.push(`  dossier cap: screenshots/ has ${shots.length} files (max 4): ${shots.join(', ')}`);
    for (const name of shots) {
      const bytes = statSync(join(shotsDir, name)).size;
      if (bytes > 262144) lines.push(`  dossier cap: screenshots/${name} is ${bytes} bytes (max 262144)`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) lines.push(`  dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
  }
  return lines.join('\n');
}

main();
