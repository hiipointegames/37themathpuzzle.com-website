// Guards for the Premium page: the facts a buyer relies on, who sees what, the calendar and the alert.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\r\n/g, '\n');
const html = read('premium/index.html'), text = html.replace(/<head>[\s\S]*?<\/head>/, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const P = require('./js/premium.js');
const NOW = Date.UTC(2026, 11, 23, 18), H = 36e5;
const store = (o) => { const k = Object.keys(o); return { length: k.length, key: (i) => k[i], getItem: (x) => (x in o ? o[x] : null) }; };
const signedIn = (extra, u = {}) => store({ other: 'x', 'sb-abc-auth-token': JSON.stringify({ user: { id: 'u1', ...u } }), ...extra });
const answer = (v, savedAt = NOW - H) => ({ 'premium.entitlement.u1': JSON.stringify({ value: { active: true, period: 'yearly', status: 'active', expiresAt: '2027-03-14T12:00:00Z', autoRenew: true, ...v }, savedAt }) });

test('the built page is up to date (if not: node tools/build-guides.mjs)', async () => {
  assert.strictEqual(html, (await import('./tools/build-guides.mjs')).buildPremium());
});

test('who is looking: visitor, guest, member, Premium', () => {
  const as = (s) => P.who(s, NOW).as;
  assert.strictEqual(as(store({})), 'visitor');
  assert.strictEqual(as(store({ 'sb-abc-auth-token': 'garbled' })), 'visitor');
  assert.strictEqual(as(signedIn({}, { is_anonymous: true })), 'visitor');
  assert.strictEqual(as(signedIn({})), 'member');
  assert.strictEqual(as(signedIn(answer({}))), 'premium');
  assert.deepStrictEqual(P.who(signedIn(answer({ autoRenew: false, period: 'monthly', status: 'cancelled' })), NOW), { as: 'premium', yearly: false, ends: true, date: Date.UTC(2027, 2, 14, 12) });
});

test('a Premium answer that is over, old, from the future, garbled or for someone else is not Premium', () => {
  const as = (x) => P.who(signedIn(x), NOW).as, at = (ms) => new Date(NOW + ms).toISOString();
  assert.strictEqual(as(answer({ active: false })), 'member');
  assert.strictEqual(as(answer({ expiresAt: at(-1000), autoRenew: false })), 'member');
  assert.strictEqual(as(answer({ expiresAt: at(-3e5) })), 'premium', 'ten minutes of room while a renewal arrives');
  assert.strictEqual(as(answer({ expiresAt: at(-7e5) })), 'member');
  assert.strictEqual(as(answer({ expiresAt: null })), 'member');
  assert.strictEqual(as(answer({}, NOW - 8 * 24 * H)), 'member');
  assert.strictEqual(as(answer({}, NOW + H)), 'member');
  assert.strictEqual(as({ 'premium.entitlement.u1': '{oops' }), 'member');
  assert.strictEqual(as({ 'premium.entitlement.u2': answer({})['premium.entitlement.u1'] }), 'member');
});

test('the calendar: midnight Central, the first day of each level, and never today', () => {
  assert.strictEqual(P.centralDay(Date.UTC(2026, 11, 24, 5, 59)), Date.UTC(2026, 11, 23));
  assert.strictEqual(P.centralDay(Date.UTC(2026, 11, 24, 6)), Date.UTC(2026, 11, 24));
  const today = Date.UTC(2026, 11, 23), l = (m, d) => P.levels(Date.UTC(2026, m - 1, d), today);
  assert.deepStrictEqual(l(4, 23), []);
  assert.deepStrictEqual(l(4, 24), ['Challenge']);
  assert.deepStrictEqual(l(9, 1), ['Easy', 'Challenge']);
  assert.deepStrictEqual(l(9, 2), ['Easy', 'Challenge', 'Expert']);
  assert.deepStrictEqual(l(12, 22).length, 3);
  assert.deepStrictEqual(l(12, 23), []);
});

test('prices, renewal, cancelling and the welcome gift are stated, and match the terms', () => {
  for (const s of ['$24.99', '$3.99', 'about $2.08 a month', '47% less', 'renews by itself', 'at least 24 hours before', 'There is no free trial', '600 stars and 3 Streak Savers', '300 stars and 2 Streak Savers', 'Premium isn’t sold on this website', 'Ask a parent or guardian first', 'doesn’t cancel the subscription']) assert.ok(text.toLowerCase().includes(s.toLowerCase()), s);
  assert.strictEqual((24.99 / 12).toFixed(2), '2.08');
  assert.strictEqual(Math.floor((1 - 24.99 / (12 * 3.99)) * 100), 47);
  assert.match(html, /href="\/terms"/); assert.match(html, /href="\/privacy"/);
  const terms = read('terms.html');
  for (const s of ['There is no free trial', 'at least 24 hours before', 'Welcome gift', 'It is a free bonus: it cannot be bought']) assert.ok(terms.replace(/\s+/g, ' ').includes(s), s);
  assert.ok(!/<form|<input/.test(html), 'nothing can be bought or typed here');
});

test('ads: true today, true if the website ever gets them, and never the first thing said', () => {
  assert.match(text, /The free iPhone and Android apps show ads/);
  assert.match(text, /This website has no ads today\. If that changes, Premium will remove them here too\./);
  assert.match(text, /Ads in the phone apps\s+Yes\s+None/);
  assert.doesNotMatch(text, /no ads, anywhere|ads are gone|if ads still show|without ads/i);
  assert.ok(text.indexOf('No ads in the phone apps') > text.indexOf('A gold star by your name'), 'after replays, Deep Stats and the looks');
  assert.doesNotMatch(html.match(/<title>.*<\/title>/)[0] + html.match(/<p class="lede">.*?<\/p>/)[0], /\bads\b/i);
  assert.match(read('index.html'), /This website has no ads today\. If that changes, Premium will remove them here too\./);
  assert.doesNotMatch(read('index.html') + read('llms.txt'), /no ads, anywhere|ad supported/i);
});

test('refunds: Apple decides its own, and we may help with Google Play, on this page and in the terms', () => {
  for (const t of [text, read('terms.html').replace(/\s+/g, ' ')]) assert.match(t, /Apple decides refunds for App Store purchases/);
  assert.doesNotMatch(read('terms.html'), /cannot issue them/);
});

test('without the script a visitor sees the visitor page, and the script-only parts are hidden, not empty', () => {
  assert.match(html, /<body data-as="visitor">/);
  for (const [, attrs, who, rest] of html.matchAll(/<\w+([^>]*) data-for="([^"]+)"([^>]*)>/g)) assert.strictEqual(/ hidden/.test(attrs + rest), !who.split(' ').includes('visitor'), who);
  assert.ok(!/<tbody><\/tbody>|<ul><\/ul>|<\/figcaption>\s*<\/figure><figcaption>/.test(html));
  assert.match(html, /<noscript><style>\.js\{display:none!important\}/);
  assert.strictEqual((html.match(/<h1/g) || []).length, 1);
});

test('every picture exists, in all three themes, and every link goes somewhere', () => {
  for (const [, f] of html.matchAll(/(?:src|href)="(\/(?:img|js|css|fonts)\/[^"]+)"/g)) assert.ok(fs.existsSync(path.join(__dirname, f)), f);
  for (const t of 'aen') for (const d of ['W5', 'W2', 'W4', 'W6', 'B5', 'R2', 'G3']) assert.ok(fs.existsSync(path.join(__dirname, `img/premium/${t}${d}.webp`)), t + d);
  const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(id), id);
  assert.ok(!/claude\.ai/.test(html));
  assert.match(read('index.html'), /href="\/premium\/"/);
  assert.match(read('sitemap.xml'), /pipdle\.com\/premium\/<\/loc>/);
});

test('ALERT: if the page script breaks, it is reported', () => {
  const src = read('js/premium.js'), sent = [];
  new Function('window', 'document', 'module', src)({ pipdleReport: (f, e) => sent.push([f, e.message]), get localStorage() { throw new Error('blocked'); } }, { body: { dataset: {} }, querySelectorAll: () => [], getElementById: () => null }, undefined);
  assert.strictEqual(sent.length, 1); assert.strictEqual(sent[0][0], 'premium-page');
  // …and so is a press that breaks later: every handler goes through safe().
  assert.ok((src.match(/\.onclick = /g) || []).length >= 4);
  assert.doesNotMatch(src, /\.onclick = (?!safe\()/);
});
