import { cpSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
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

const shots = readdirSync(join(root, 'screenshots'), { withFileTypes:true });
const images = shots.filter(entry => entry.isFile() && !entry.name.startsWith('.'));
if (images.length < 3 || images.length > 4) throw new Error('Expected three or four browser renders in screenshots/.');
mkdirSync(destination, { recursive:true });
for (const directory of ['game', 'screenshots']) {
  cpSync(join(root, directory), join(destination, directory), { recursive:true });
}
writeFileSync(join(destination, 'dossier.json'), buildDossier(destination, caps));
