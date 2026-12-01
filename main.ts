// Package a static arcade cabinet. This entrypoint deliberately finishes without a server.
import { cpSync, mkdirSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
// Validate screenshot count and ordinary files before producing the hand-in.
const pictures = readdirSync(join(root, 'screenshots')).filter(name => !name.startsWith('.'));
if (pictures.length < 3 || pictures.length > 4) throw new Error('Provide three or four real browser screenshots');
for (const name of pictures) {
  const info = lstatSync(join(root, 'screenshots', name));
  if (!info.isFile() || !/^[A-Za-z0-9_][A-Za-z0-9._-]*\.(png|jpe?g)$/i.test(name) || info.size > 262144) {
    throw new Error('Invalid screenshot: ' + name);
  }
}
mkdirSync(output, { recursive: true });
for (const directory of ['game', 'screenshots']) {
  cpSync(join(root, directory), join(output, directory), { recursive: true });
}
const dossier = buildDossier(output, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(output, 'dossier.json'), dossier);
console.log('Packaged NEON DRIFT: game/, screenshots/, dossier.json');
