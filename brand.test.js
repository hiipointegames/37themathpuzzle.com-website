// Brand guard: every public page uses the values in ./brand.js.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const BRAND = require('./brand');

const ROOT = __dirname;
const SKIP_DIRS = new Set(['.git', 'node_modules', 'tools']); // tools: not deployed; its guides are checked as built pages

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) walk(path.join(dir, e.name), out); }
    else out.push(path.join(dir, e.name));
  }
  return out;
}
const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');
const files = walk(ROOT);
const pages = files.filter((f) => f.endsWith('.html') && !path.basename(f).startsWith('google'));
const textFiles = files.filter((f) => /\.(html|txt|xml|js|json)$/.test(f) && !f.endsWith('.test.js') && rel(f) !== 'brand.js');

test('no page uses the old game name', () => {
  // No exemption: Bryce asked for the old name gone from every page, structured data included (2026-12-07).
  const hits = textFiles.filter((f) => BRAND.OLD_NAME_PATTERN.test(fs.readFileSync(f, 'utf8')));
  assert.deepStrictEqual(hits.map(rel), []);
});

test('no page links to the old domains (the old .com redirects, the old .app is being retired)', () => {
  // vercel.json is exempt: it names the old hosts in order to redirect them.
  const hits = textFiles.filter((f) => rel(f) !== 'vercel.json' && BRAND.OLD_DOMAIN_PATTERN.test(fs.readFileSync(f, 'utf8')));
  assert.deepStrictEqual(hits.map(rel), []);
});

test('every canonical URL is on the main site address', () => {
  for (const f of pages) {
    const m = fs.readFileSync(f, 'utf8').match(/<link rel="canonical" href="([^"]+)"/);
    if (m) assert.ok(m[1].startsWith(BRAND.SITE + '/'), `${rel(f)}: ${m[1]}`);
  }
});

test('every page has the favicon and the apple-touch-icon, and the files exist', () => {
  for (const f of pages) {
    const t = fs.readFileSync(f, 'utf8');
    assert.match(t, /<link rel="icon" href="\/favicon\.ico"/, rel(f));
    assert.match(t, /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png">/, rel(f));
  }
  for (const icon of ['favicon.ico', 'favicon-32x32.png', 'apple-touch-icon.png', 'og-card.jpg', 'app-icon.jpg', 'app-icon.webp']) {
    assert.ok(fs.existsSync(path.join(ROOT, icon)), icon);
  }
});

test('the home page states the one-liner under its name, and its meta descriptions are the one-liner', () => {
  const t = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(t, new RegExp(`<p class="nm">${BRAND.NAME}</p>\\s*<p class="tg">[^<]+</p>\\s*<p class="hero-lead">${BRAND.ONE_LINER} `));
  for (const tag of ['name="description"', 'property="og:description"', 'name="twitter:description"']) {
    assert.ok(t.includes(`<meta ${tag} content="${BRAND.ONE_LINER}">`), tag);
  }
  assert.match(t, /<title>Pipdle \|/);
});

test('schema.org: the game is named Pipdle and the organization links both store pages', () => {
  const t = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const graph = JSON.parse(t.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const game = graph.find((n) => [].concat(n['@type']).includes('VideoGame'));
  assert.strictEqual(game.name, BRAND.NAME);
  const org = graph.find((n) => n['@type'] === 'Organization');
  assert.ok(org.sameAs.some((u) => u.startsWith('https://apps.apple.com/')), 'App Store');
  assert.ok(org.sameAs.some((u) => u.startsWith('https://play.google.com/')), 'Google Play');
});

test('app-ads.txt and ads.txt are unchanged by the rebrand (AdMob reads app-ads.txt)', () => {
  const line = 'google.com, pub-6906001828646372, DIRECT, f08c47fec0942fa0';
  assert.strictEqual(fs.readFileSync(path.join(ROOT, 'app-ads.txt'), 'utf8').trim(), line);
  assert.strictEqual(fs.readFileSync(path.join(ROOT, 'ads.txt'), 'utf8').trim(), line);
});

test('the legal pages keep their paths', () => {
  const v = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  for (const p of ['/privacy', '/terms', '/delete-account']) {
    assert.ok(v.rewrites.some((r) => r.source === p), p);
  }
});

test('the old .com redirects to the same path on the main site, except the files crawlers must fetch directly', () => {
  const v = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  for (const host of ['www.37themathpuzzle.com', '37themathpuzzle.com']) {
    const r = v.redirects.find((x) => (x.has || []).some((h) => h.type === 'host' && h.value === host));
    assert.ok(r, host);
    assert.strictEqual(r.destination, BRAND.SITE + '/$1');
    assert.strictEqual(r.permanent, true);
    // Vercel matches the source as a regex over the path: check it the same way.
    const re = new RegExp('^' + r.source + '$');
    for (const kept of ['/app-ads.txt', '/ads.txt', '/google25ecc382b541775d.html']) assert.ok(!re.test(kept), `${kept} must not redirect`);
    for (const moved of ['/', '/privacy', '/terms', '/delete-account', '/play/k3xa2b9q', '/blog/why-37/', '/app-ads.txt.bak']) {
      assert.ok(re.test(moved), `${moved} must redirect`);
    }
  }
});

test('the ended $37 giveaway is mentioned nowhere, and its pages are gone', () => {
  // vercel.json is exempt: it names /drawing in order to redirect it.
  const hits = textFiles.filter((f) => rel(f) !== 'vercel.json' && BRAND.GIVEAWAY_PATTERN.test(fs.readFileSync(f, 'utf8')));
  assert.deepStrictEqual(hits.map(rel), []);
  assert.ok(!fs.existsSync(path.join(ROOT, 'drawing')), 'drawing/ removed');
});

test('the old giveaway URLs answer a 301 to the home page, never a 404', () => {
  const v = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  for (const src of ['/drawing', '/drawing/', '/drawing/:path+', '/draw', '/draw/', '/draw/:path+']) {
    const r = v.redirects.find((x) => x.source === src);
    assert.ok(r, src);
    assert.strictEqual(r.destination, '/');
    assert.strictEqual(r.statusCode, 301);
  }
  assert.ok(!v.rewrites.some((r) => /^\/draw/.test(r.source)), 'no rewrite still points into drawing/');
});

test('Wordle appears only as a comparison, never as if Pipdle were part of it', () => {
  const hits = textFiles.filter((f) => BRAND.WORDLE_CLAIM_PATTERN.test(fs.readFileSync(f, 'utf8')));
  assert.deepStrictEqual(hits.map(rel), []);
  const t = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const names = (t.match(/"alternateName": \[([\s\S]*?)\]/) || [, ''])[1];
  assert.ok(!/wordle/i.test(names), 'Wordle is not one of our names');
  assert.match(t, /not connected to Wordle or The New York Times/);
});

test('the "Why 37?" naming story is gone everywhere, and its old address 301s to the guides', () => {
  // vercel.json is exempt: it names the old address in order to redirect it.
  const hits = textFiles.filter((f) => rel(f) !== 'vercel.json' && /why-37|why 37|started as 37/i.test(fs.readFileSync(f, 'utf8')));
  assert.deepStrictEqual(hits.map(rel), []);
  assert.ok(!fs.existsSync(path.join(ROOT, 'blog', 'why-37')), 'blog/why-37 removed');
  const v = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  for (const src of ['/blog/why-37', '/blog/why-37/']) {
    const r = v.redirects.find((x) => x.source === src);
    assert.ok(r, src);
    assert.strictEqual(r.destination, '/guides/');
    assert.strictEqual(r.statusCode, 301);
  }
});

test('no page, legal page or llms.txt mentions 37: the target is random now (Bryce, 2026-12-07)', () => {
  // Identifiers that cannot change are removed before checking: the Google Play package id, the
  // social handles, the AdSense publisher id, and decimals inside SVG paths and CSS. vercel.json
  // names the old hosts to redirect them; ads.txt files carry the publisher id.
  // js/practice-rules.js is the game's own code and rolls: a random target can be any number. js/qrcode.js is a library's number tables.
  const skip = new Set(['vercel.json', 'ads.txt', 'app-ads.txt', 'js/practice-rules.js', 'js/qrcode.js']);
  const hits = [];
  for (const f of textFiles) {
    if (skip.has(rel(f)) || path.basename(f).startsWith('google')) continue;
    const t = fs.readFileSync(f, 'utf8')
      .replace(/com\.hiipointegames\.themathpuzzle37/g, '')
      .replace(/@?37-?themathpuzzle/g, '')
      .replace(/pub-6906001828646372/g, '')
      .replace(/\d*\.\d+/g, '');
    const m = t.match(/.{0,40}(\b37\b|15:37|the ?math ?puzzle).{0,40}/i);
    if (m) hits.push(`${rel(f)}: ${m[0]}`);
  }
  assert.deepStrictEqual(hits, []);
});

test('no page sends players to the old game address: the game is at /game on this site (David, 2026-12-23)', () => {
  // terms.html and privacy.html are exempt until the switch: they must describe every service that exists.
  const hits = textFiles.filter((f) => !['terms.html', 'privacy.html', 'vercel.json'].includes(rel(f)) && !rel(f).startsWith('api/')
    && /pipdle\.app|class="web-btn"|class="jump-play"/i.test(fs.readFileSync(f, 'utf8')));
  assert.deepStrictEqual(hits.map(rel), []);
});

test('until our fonts arrive, a stand-in of the same size holds their place, so nothing jumps', () => {
  for (const file of ['css/home.css', 'css/guide.css']) {
    const css = require('node:fs').readFileSync(require('node:path').join(__dirname, file), 'utf8');
    for (const [name, size] of [['Unbounded', '138%'], ['Inter', '106%']]) {
      assert.match(css, new RegExp(`font-family:"${name} Stand-in";src:local\\([^}]*size-adjust:${size}`), `${file} ${name}`);
      assert.match(css, new RegExp(`:"${name}","${name} Stand-in",`), `${file} uses the ${name} stand-in`);
    }
  }
});

// For pictures the nightly check only tells us; people do the removing (app repo, 20261224010000_account_forget.sql).
test('the privacy page does not promise that leftovers go by themselves', () => {
  const text = fs.readFileSync(path.join(ROOT, 'privacy.html'), 'utf8').replace(/\s+/g, ' ');
  assert.ok(!text.includes('is removed by a daily check'));
  assert.ok(text.includes('A daily check looks for anything that slips through, and we remove it.'));
});
