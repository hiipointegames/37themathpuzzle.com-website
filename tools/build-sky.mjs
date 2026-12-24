// Builds the night sky every page shares. Run from this repo: node tools/build-sky.mjs <path to app repo>
//   img/clouds-wide.webp, clouds-tall.webp: only the soft colored clouds of the original art, so stretching never shows.
//   img/stars.svg: the stars, as shapes. The browser draws them at the screen's own sharpness, on any screen.
import { createRequire } from 'node:module';
import fs from 'node:fs'; import path from 'node:path';

const app = path.resolve(process.argv[2] || '../repo');
const sharp = createRequire(app + '/package.json')('sharp');
for (const [name, width] of [['wide', 960], ['tall', 540]]) {
  await sharp(`${app}/src/web-game/img/sky-${name}.webp`).resize(width).median(9).blur(5).modulate({ saturation: 1.5, brightness: 1.12 }).webp({ quality: 92, smartSubsample: true }).toFile(`img/clouds-${name}.webp`);
}

// One tile, repeated. Nothing sits on its edge, so the seams never show.
const SIZE = 900, TINT = ['#fff', '#cfe6ff', '#ffe6c4', '#e6d4ff'];
let seed = 37; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const at = (edge) => (edge + rnd() * (SIZE - 2 * edge)).toFixed(1);
let dots = '';
for (let i = 0; i < 190; i++) {
  const near = rnd(), r = near > 0.93 ? 1 + rnd() * 0.35 : 0.35 + rnd() * 0.4;
  dots += `<circle cx="${at(3)}" cy="${at(3)}" r="${r.toFixed(2)}" fill="${TINT[Math.floor(rnd() * 4)]}" opacity="${(near > 0.93 ? 1 : 0.55 + rnd() * 0.45).toFixed(2)}"/>`;
}
for (let i = 0; i < 4; i++) { const x = at(20), y = at(20); dots += `<circle cx="${x}" cy="${y}" r="7" fill="url(#g)"/><circle cx="${x}" cy="${y}" r="1.2" fill="#fff"/>`; }
fs.writeFileSync('img/stars.svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}"><radialGradient id="g"><stop stop-color="#dfeaff" stop-opacity=".5"/><stop offset=".35" stop-color="#dfeaff" stop-opacity=".14"/><stop offset="1" stop-color="#dfeaff" stop-opacity="0"/></radialGradient>${dots}</svg>\n`);
for (const f of ['clouds-wide.webp', 'clouds-tall.webp', 'stars.svg']) console.log(f, fs.statSync('img/' + f).size, 'bytes');
