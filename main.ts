import { lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { resolve, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const destination = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

const folders = ['game', 'screenshots'] as const;
const within = (child: string, parent: string) => child === parent || child.startsWith(parent + sep);

function checkImageManifest(): void {
  const planned: {name:string}[] = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8'));
  const actual = readdirSync(join(root, 'screenshots'), { withFileTypes:true });
  if (actual.length < 3 || actual.length > 4 || actual.some(e => !e.isFile() || !/^[A-Za-z0-9_][A-Za-z0-9_.-]{0,122}\.jpg$/.test(e.name))) {
    throw new Error('screenshots/ must contain three or four plain JPEG renders.');
  }
  if (planned.map(x => x.name).sort().join('\n') !== actual.map(x => x.name).sort().join('\n')) {
    throw new Error('shots.json does not match screenshots/. Run the browser capture tool.');
  }
}

function copyTree(source: string, target: string): void {
  const info = lstatSync(source);
  if (info.isDirectory()) {
    // Fresh modes, never the archive's potentially read-only permissions.
    mkdirSync(target, { mode:0o755 });
    for (const name of readdirSync(source).sort()) copyTree(join(source, name), join(target, name));
  } else if (info.isFile()) {
    writeFileSync(target, readFileSync(source), { flag:'wx', mode:0o644 });
  } else {
    throw new Error(`Expected a plain file or directory: ${source}`);
  }
}

function exportWorkshop(): void {
  checkImageManifest();
  for (const name of folders) if (within(destination, resolve(root, name))) {
    throw new Error('The output directory cannot live inside a source tree.');
  }
  mkdirSync(destination, { recursive:true });
  const out = realpathSync(destination);
  for (const name of folders) {
    const source = realpathSync(join(root, name));
    const target = join(out, name);
    if (within(target, source) || within(source, target) || within(out, source)) {
      throw new Error(`Output overlaps the ${name}/ source tree.`);
    }
  }

  // Validate a fresh staging tree before replacing any prior output. In
  // particular, deleted images must not linger when reusing an output path.
  const stage = mkdtempSync(join(out, '.knot-export-'));
  try {
    for (const name of folders) copyTree(join(root, name), join(stage, name));
    const dossier = buildDossier(stage, caps);
    if (dossier.length > 1.5 * 1024 * 1024) throw new Error('Dossier exceeds its 1.5 MiB cap.');
    writeFileSync(join(stage, 'dossier.json'), dossier);
    for (const name of [...folders, 'dossier.json']) {
      const target = join(out, name);
      rmSync(target, { recursive:true, force:true });
      renameSync(join(stage, name), target);
    }
  } catch (error) {
    try {
      rmSync(stage, { recursive:true, force:true });
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'Export failed and its staging directory could not be removed.');
    }
    throw error;
  }
  rmSync(stage, { recursive:true, force:true });
}

exportWorkshop();
