// www.pipdle.com/game is the game's own project, passed through (vercel.json). NEVER publish this before that project
// answers at /game: every Play button on the site would open a 404.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const v = JSON.parse(fs.readFileSync(path.join(__dirname, 'vercel.json'), 'utf8'));
const GAME = 'https://37themathpuzzle-app.vercel.app';

test('/game and everything under it goes to the game project, and nothing else does', () => {
  const out = v.rewrites.filter((r) => /^https?:/.test(r.destination));
  assert.deepEqual(out, [
    { source: '/game', destination: `${GAME}/game` },
    // Needed on its own: ':path*' does not match an empty rest, and the installed web app opens at /game/.
    { source: '/game/', destination: `${GAME}/game/` },
    { source: '/game/:path*', destination: `${GAME}/game/:path*` },
  ]);
});

test('it points at the project itself, never at an old address that will forward back here (an endless loop)', () => {
  for (const r of v.rewrites) assert.doesNotMatch(r.destination, /pipdle\.app|37themathpuzzle\.app|schools\./);
});

test('no file or forward of the website sits in front of /game', () => {
  assert.equal(fs.existsSync(path.join(__dirname, 'game')), false);
  assert.equal(fs.existsSync(path.join(__dirname, 'game.html')), false);
  assert.deepEqual(v.redirects.filter((r) => !r.has && /^\/game/.test(r.source)), []);
});
