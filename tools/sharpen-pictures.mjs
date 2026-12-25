// Remakes the pictures that were smaller than a phone's or laptop's screen needs, from the full-size originals.
// Run from this repo: node tools/sharpen-pictures.mjs <path to app repo> <folder "designs" of the pipdle.com notes>
import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path';

const sharp = createRequire(path.resolve(process.argv[2]) + '/package.json')('sharp'), from = process.argv[3];
const save = async (picture, to, quality) => { await picture.webp({ quality, alphaQuality: to.includes('ring') ? 60 : 90, effort: 6 }).toFile(to + '.new'); fs.renameSync(to + '.new', to); console.log(to, fs.statSync(to).size, 'bytes'); };

for (const f of fs.readdirSync('img/premium').filter((n) => /^[aen][WBRG]\d\.webp$/.test(n))) {
  await save(sharp(`${from}/premium/raw/${f.replace('webp', 'png')}`).trim().resize(200), `img/premium/${f}`, 76);
}
await save(sharp(`${from}/home/raw/h-white.png`).trim().resize(680), 'img/h-white.webp', 74); // the big die in the middle of the galaxy
await save(sharp(`${from}/home/img/ring.webp`).resize(520), 'img/ring.webp', 58);
