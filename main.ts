// Starshard Salvage — entrypoint for the make.fun grader (Node 22,
// standard library only). Copies game/ and screenshots/ from this
// repository into the output directory and writes dossier.json with
// buildDossier from vendor/makefun-game.ts. Deterministic: two runs
// write byte-identical output.
import { buildDossier } from './vendor/makefun-game.ts';
import {
  chmodSync,
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync
} from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME_MAX_ENTRIES = 993;
const GAME_MAX_BYTES = 48 * 1024 * 1024;
const OUTPUT_MAX_ENTRIES = 1000;
const OUTPUT_MAX_BYTES = 64 * 1024 * 1024;
const DOSSIER_MAX_BYTES = 1536 * 1024;

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outputDir = resolve(
  process.env.MAKEFUN_OUTPUT_DIR || '/output'
);

function fail(message) {
  throw new Error(`main.ts: ${message}`);
}

// Walk a directory tree in sorted order, collecting relative file paths
// and directory paths. Symlinks are refused: the gate only accepts
// plain files and directories.
function collectEntries(rootDir, relativeDir) {
  const entries = [];
  const names = readdirSync(join(rootDir, relativeDir)).sort();
  for (const name of names) {
    const relative = relativeDir ? `${relativeDir}/${name}` : name;
    const full = join(rootDir, relative);
    const info = lstatSync(full);
    if (info.isSymbolicLink()) {
      fail(`refusing symbolic link at ${relative}`);
    }
    if (info.isDirectory()) {
      entries.push({ relative, isDirectory: true, bytes: 0 });
      entries.push(...collectEntries(rootDir, relative));
    } else if (info.isFile()) {
      entries.push({ relative, isDirectory: false, bytes: info.size });
    } else {
      fail(`refusing special file at ${relative}`);
    }
  }
  return entries;
}

function countTree(rootDir) {
  const entries = collectEntries(rootDir, '');
  const files = entries.filter((entry) => !entry.isDirectory);
  const totalBytes = files.reduce((sum, file) => sum + file.bytes, 0);
  return { entries, files, totalBytes };
}

function copyTree(sourceDir, targetDir) {
  const entries = collectEntries(sourceDir, '');
  for (const entry of entries) {
    const source = join(sourceDir, entry.relative);
    const target = join(targetDir, entry.relative);
    if (entry.isDirectory) {
      mkdirSync(target, { recursive: true });
    } else {
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(source, target);
    }
  }
}

function main() {
  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
    fail('game/ directory is missing');
  }
  if (!existsSync(join(gameDir, 'index.html'))) {
    fail('game/index.html is missing');
  }
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
    fail('screenshots/ directory is missing');
  }

  const gameTree = countTree(gameDir);
  if (gameTree.entries.length > GAME_MAX_ENTRIES) {
    fail(`game/ holds ${gameTree.entries.length} entries, over the cap of ${GAME_MAX_ENTRIES}`);
  }
  if (gameTree.totalBytes > GAME_MAX_BYTES) {
    fail(`game/ holds ${gameTree.totalBytes} bytes, over the cap of ${GAME_MAX_BYTES}`);
  }
  const shotFiles = readdirSync(shotsDir)
    .filter((name) => !name.startsWith('.'))
    .sort();
  if (shotFiles.length < 3 || shotFiles.length > 4) {
    fail(`screenshots/ holds ${shotFiles.length} images, need 3 or 4`);
  }

  // Start from a clean output directory so stale files can never leak in.
  // Clear only the entries inside it: the grader's /output is a mount
  // point that the program cannot remove, rename or chmod itself
  // (rmSync on /output fails with EACCES and exits 1).
  mkdirSync(outputDir, { recursive: true });
  for (const name of readdirSync(outputDir)) {
    rmSync(join(outputDir, name), { recursive: true, force: true });
  }

  copyTree(gameDir, join(outputDir, 'game'));
  copyTree(shotsDir, join(outputDir, 'screenshots'));

  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: GAME_MAX_ENTRIES,
    game_max_bytes: GAME_MAX_BYTES,
    game_path_max_bytes: 1000
  });
  if (dossier.length > DOSSIER_MAX_BYTES) {
    fail(`dossier.json is ${dossier.length} bytes, over the cap of ${DOSSIER_MAX_BYTES}`);
  }
  writeFileSync(join(outputDir, 'dossier.json'), dossier);

  // The grader reads /output as another user, so every file it leaves
  // there must be world-readable (0644) and every directory world
  // readable and enterable (0755), whatever the process umask is:
  // copied files keep their read-only source mode and fresh files and
  // directories take the umask's mode, so set them explicitly.
  for (const entry of collectEntries(outputDir, '')) {
    chmodSync(join(outputDir, entry.relative), entry.isDirectory ? 0o755 : 0o644);
  }

  // Whole-output caps: game/ + screenshots/ + dossier.json share them.
  const outputTree = countTree(outputDir);
  const dossierBytes = statSync(join(outputDir, 'dossier.json')).size;
  if (outputTree.entries.length > OUTPUT_MAX_ENTRIES) {
    fail(`/output holds ${outputTree.entries.length} entries, over the cap of ${OUTPUT_MAX_ENTRIES}`);
  }
  if (outputTree.totalBytes > OUTPUT_MAX_BYTES) {
    fail(`/output holds ${outputTree.totalBytes} bytes, over the cap of ${OUTPUT_MAX_BYTES}`);
  }

  const gameFiles = gameTree.files.length;
  const gameBytes = gameTree.totalBytes;
  console.log(
    `main.ts: wrote ${outputDir} — game/ ${gameFiles} files, ${gameBytes} bytes; ` +
    `screenshots/ ${shotFiles.length} images; dossier.json ${dossierBytes} bytes`
  );
}

main();
