// Guards for the guide pages: every sum is true by the game's real rules, both founders are named,
// the first state of each toy is in the HTML, and links, look and search data are in order.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const BRAND = require('./brand');

const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\r\n/g, '\n');
const GUIDES = fs.readdirSync(__dirname).filter((d) => fs.existsSync(path.join(__dirname, d, 'index.html')) && fs.existsSync(path.join(__dirname, d, 'data.js'))).sort();
const ctx = {};
vm.createContext(ctx);
vm.runInContext(read('js/practice-rules.js') + ';this.R = PipdleRules;', ctx);
const value = (eq) => { const r = ctx.R.evaluateEquation(eq.replace(/[gbr]/g, '')); return r.valid ? r.result : null; };
const text = (html) => html.replace(/<head>[\s\S]*?<\/head>/, '').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const data = (g) => { const f = `${g}/data.js`; return fs.existsSync(path.join(__dirname, f)) ? new Function(read(f) + ';return GUIDE')() : {}; };

test('the guides are found', () => assert.ok(GUIDES.includes('order-of-operations')));

for (const g of GUIDES) {
  const html = read(`${g}/index.html`), GUIDE = data(g);

  test(`${g}: every sum the reader plays with is true by the real rules`, () => {
    const last = (GUIDE.steps || []).at(-1);
    for (const s of GUIDE.steps || []) assert.strictEqual(value(s.eq), value(last.eq), s.eq);
    const totals = (GUIDE.toy || []).map((t) => value(t.eq));
    assert.ok(!totals.includes(null)); assert.strictEqual(new Set(totals).size, totals.length, 'each choice gives its own total');
    for (const q of (GUIDE.quiz || []).filter((x) => !x.right)) { assert.notStrictEqual(value(q.eq), null, q.eq); assert.notStrictEqual(value(q.eq), q.no, q.eq); assert.ok(q.why && q.trap); }
  });

  test(`${g}: every "a = b" in the text is true`, () => {
    for (const [, l, r] of html.replace(/<head>[\s\S]*?<\/head>/, '').replace(/<\/?(?:td|th|tr|p|h\d|li|div|section|figure)[^>]*>/g, ' | ').replace(/<[^>]+>/g, '').matchAll(/(?<![\d+−×÷^(] ?)((?:[\d(][\d()+−×÷^ ]*[+−×÷^][\d()+−×÷^ ]*[\d)]))\s*=\s*(\d+)(?![\d ]*[+−×÷^])/g)) {
      const eq = l.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/ /g, '');
      assert.strictEqual(value(eq), Number(r), `${l} = ${r}`);
    }
  });

  test(`${g}: the built page is up to date (if not: node tools/build-guides.mjs)`, async () => {
    const { build } = await import('./tools/build-guides.mjs');
    assert.ok(build(g) === html, `${g}/index.html differs from tools/guides/${g}.html`);
  });

  test(`${g}: the first state of each toy is already in the HTML, and the page loads its scripts`, () => {
    const numbers = (id) => [...html.match(new RegExp(`id="${id}">(.*?)</div>`))[1].matchAll(/data-n="(\d)"|class="num">(\d+)</g)].map((m) => m[1] || m[2]).join('');
    const digits = (eq) => eq.replace(/\D/g, '');
    if (GUIDE.steps) assert.strictEqual(numbers('seq'), digits(GUIDE.steps[0].eq));
    if (GUIDE.toy) { assert.strictEqual(numbers('peq'), digits(GUIDE.toy[0].eq)); assert.ok(html.includes(`id="ptot">${value(GUIDE.toy[0].eq)}<`)); }
    if (GUIDE.quiz) assert.strictEqual(numbers('qq'), digits(GUIDE.quiz[0].eq));
    for (const s of ['/js/report.js', '/js/guide.js']) assert.ok(html.includes(`<script src="${s}" defer>`), s);
  });

  test(`${g}: one h1, both founders named with a way to reach us, canonical and dates agree`, () => {
    assert.strictEqual((html.match(/<h1[ >]/g) || []).length, 1);
    assert.match(text(html), /By Bryce Casper and David Kearney/);
    assert.match(html, /id="authors"[\s\S]*mailto:contactus@hiipointegames\.com/);
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    const article = graph.find((n) => n['@type'] === 'Article');
    assert.deepStrictEqual(article.author.map((a) => a.name), ['Bryce Casper', 'David Kearney']);
    assert.ok(html.includes(`<link rel="canonical" href="${BRAND.SITE}/${g}/">`));
    assert.ok(html.includes(`<time datetime="${article.dateModified}">`), 'the visible date is the one search engines get');
    assert.match(read('sitemap.xml'), new RegExp(`/${g}/</loc><lastmod>${article.dateModified}<`));
  });

  test(`${g}: every link, picture and section exists, and Play goes to /game`, () => {
    const idsIn = (h) => new Set([...h.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    for (const [, u] of html.matchAll(/(?:href|src)="([/#][^"]*)"/g)) {
      const [p, hash] = u.split('#');
      if (hash) assert.ok(idsIn(p ? read(p.slice(1) + 'index.html') : html).has(hash), u);
      if (!p || p === '/' || p === '/game') continue;
      assert.ok([p, p + 'index.html', p + '.html'].some((f) => fs.existsSync(path.join(__dirname, f)) && fs.statSync(path.join(__dirname, f)).isFile()), u);
    }
    assert.match(html, /href="\/game"/);
  });
}

test('the guides wear the same colors as the home page', () => {
  const pick = (css, n) => css.match(new RegExp(`--${n}:(#[0-9a-f]{6})`, 'i'))[1];
  for (const n of ['bg', 'gold', 'cy', 'mg', 'gr', 'soft', 'line']) assert.strictEqual(pick(read('css/guide.css'), n), pick(read('css/home.css'), n), n);
  for (const [, f] of read('css/guide.css').matchAll(/url\((\/[^)]+)\)/g)) assert.ok(fs.existsSync(path.join(__dirname, f)), f);
});

test('no style rule wipes out the dice pictures (a "background:" shorthand on .die would)', () => {
  assert.doesNotMatch(read('css/guide.css'), /\.die\{[^}]*background:/);
});

test('ALERT: a guide part that breaks is reported, once, from the live site only', () => {
  const run = (host) => {
    const sent = [], w = { location: { hostname: host, pathname: '/x/' }, navigator: { userAgent: 't' }, console: { error() {} }, crypto: globalThis.crypto, Uint8Array,
      fetch: (u, o) => { sent.push(o.body); return Promise.resolve(); }, document: { getElementById: () => null, querySelectorAll: () => [] } };
    w.window = w; vm.createContext(w);
    vm.runInContext(read('js/report.js'), w);
    vm.runInContext('var GUIDE = { steps: [{ eq: "1+1", hot: [] }] };' + read('js/guide.js'), w);
    return sent;
  };
  const [body] = run('www.pipdle.com');
  assert.match(body, /guide-page/); assert.match(body, /"url":"https:\/\/www\.pipdle\.com\/x\/"/);
  assert.strictEqual(run('127.0.0.1').length, 0);
});

test('the list of guides and the glossary are built from the source, and list every guide', async () => {
  const { buildIndex, buildGlossary, slugs, TERMS } = await import('./tools/build-guides.mjs');
  for (const [file, html] of [['guides/index.html', buildIndex()], ['glossary/index.html', buildGlossary()]]) {
    assert.strictEqual(read(file), html, `${file} is out of date: run node tools/build-guides.mjs`);
    assert.strictEqual((html.match(/<h1/g) || []).length, 1);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); assert.strictEqual(new Set(ids).size, ids.length, 'no id twice');
    for (const [, u] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(u), u);
    JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.ok(read('sitemap.xml').includes(`https://www.pipdle.com/${file.split('/')[0]}/</loc>`), file);
  }
  for (const s of slugs) assert.strictEqual(buildIndex().split(`href="/${s}/"`).length, 2, `${s} is listed once`);
  assert.ok(TERMS.flatMap((g) => g[2]).length >= 20);
});

test('every merged page forwards, for now with a temporary forward, to a page that exists', () => {
  const list = JSON.parse(read('vercel.json')).redirects;
  for (const old of ['math-games-for-kids', 'blog', 'blog/get-better-at-mental-math', 'blog/how-the-math-wordle-was-born', 'blog/pemdas-bodmas-bidmas', 'blog/summer-math-slide', 'blog/why-daily-puzzles-stick']) {
    assert.ok(!fs.existsSync(path.join(__dirname, old, 'index.html')), `${old} is gone`);
    assert.ok(!read('sitemap.xml').includes(`pipdle.com/${old}/<`), `${old} left the sitemap`);
    for (const source of [`/${old}`, `/${old}/`]) {
      const r = list.find((x) => x.source === source); assert.ok(r, source);
      assert.strictEqual(r.permanent, false, 'temporary until the new site has had a good week');
      assert.ok(fs.existsSync(path.join(__dirname, r.destination, 'index.html')), r.destination);
    }
  }
  for (const f of ['index.html', 'llms.txt', 'guides/index.html', 'glossary/index.html']) assert.ok(!/pipdle\.com\/blog|href="\/blog|math-games-for-kids/.test(read(f)), `${f} links to an old page`);
});

test('legal pages and the "not found" page: the new look, our own fonts, shared menu and footer', async () => {
  const { build404, footer } = await import('./tools/build-guides.mjs');
  assert.strictEqual(read('404.html'), build404(), 'run node tools/build-guides.mjs');
  assert.match(read('404.html'), /content="noindex"/);
  for (const f of ['privacy.html', 'terms.html', 'delete-account.html', '404.html']) {
    const html = read(f);
    assert.ok(html.endsWith(footer), f + ' footer'); assert.ok(!/googleapis\.com\/css|<style>/.test(html), f);
    assert.strictEqual((html.match(/<h1/g) || []).length, 1, f); assert.match(html, /class="skip" href="#main"[\s\S]*<main id="main">/);
    for (const [, u] of html.matchAll(/(?:src|href)="(\/(?:img|css)\/[^"]+)"/g)) assert.ok(fs.existsSync(path.join(__dirname, u)), u);
  }
});
