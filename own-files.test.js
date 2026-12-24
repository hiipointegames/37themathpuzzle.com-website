// Every page serves its own files: opening one must not make the visitor's browser fetch a font, script, style or
// picture from another company. Links people click, search data and our own backend calls are not files of the page.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\r\n/g, '\n');
const FILES = fs.readdirSync(__dirname, { recursive: true }).map((f) => String(f).replace(/\\/g, '/')).filter((f) => /\.(html|css|js|svg)$/.test(f) && !/(^|\/)(node_modules|tools|api|\.git|\.vercel)\/|\.test\.js$/.test(f));
const OUT = '(?:https?:)?//';
const OURS = /^(https:)?\/\/www\.pipdle\.com\//;

/** Every address on another site that opening this file would fetch. */
function outside(src) {
  const found = [];
  const add = (u) => { if (!OURS.test(u)) found.push(u); };
  for (const [tag] of src.matchAll(/<[a-z][^>]*>/gi)) {
    // On a <link>, only these are the address of a page, not of a file.
    if (/^<link\b/i.test(tag) ? !/rel="(canonical|alternate|author|license)"/i.test(tag) : !/^<(a|area)\b/i.test(tag)) {
      for (const [, u] of tag.matchAll(new RegExp(`\\s(?:src|srcset|href|poster|data|action|xlink:href)\\s*=\\s*["']?(${OUT}[^"'\\s>]+)`, 'gi'))) add(u);
    }
  }
  for (const re of [`url\\(\\s*["']?(${OUT}[^"')]+)`, `@import\\s+["'](${OUT}[^"']+)`, `\\.(?:src|srcset)\\s*=\\s*["'\`](${OUT}[^"'\`]+)`, `setAttribute\\(\\s*["'](?:src|srcset)["']\\s*,\\s*["'\`](${OUT}[^"'\`]+)`, `\\bimport\\s*(?:\\(\\s*|[^"'()\\n]*from\\s*)?["'](${OUT}[^"']+)`, `(?:importScripts|new Worker|new Audio)\\(\\s*["'](${OUT}[^"']+)`]) for (const [, u] of src.matchAll(new RegExp(re, 'gi'))) add(u);
  return found;
}

test('the check itself catches each way a page can load a file from another site', () => {
  for (const bad of ['<link href="https://fonts.googleapis.com/css2?family=X" rel="stylesheet">', '<link rel="preconnect" href="https://fonts.gstatic.com">', '<script async src="//cdn.example.com/a.js"></script>', "<img src='https://example.com/a.png'>", '@font-face{src:url(https://example.com/a.woff2)}', "@import 'https://example.com/a.css';", "s.src = 'https://cdn.jsdelivr.net/npm/x.js';", "import('https://example.com/a.js')", "import x from 'https://example.com/a.js'", "el.setAttribute('src', 'https://example.com/a.js')"]) assert.ok(outside(bad).length, bad);
  for (const fine of ['<a href="https://apps.apple.com/app/x">x</a>', '<link rel="canonical" href="https://www.pipdle.com/">', '<meta property="og:image" content="https://www.pipdle.com/og-card.jpg">', '<script src="/js/a.js"></script>', 'url(/fonts/a.woff2)']) assert.deepStrictEqual(outside(fine), [], fine);
});

test('no page, style or script loads a file from another site', () => {
  assert.ok(FILES.filter((f) => f.endsWith('.html')).length > 15 && FILES.includes('play/index.html') && FILES.includes('css/home.css'));
  for (const f of FILES) {
    assert.deepStrictEqual(outside(read(f)), [], f);
    if (f.endsWith('.html') || f.endsWith('.css')) assert.doesNotMatch(read(f), /googleapis\.com|gstatic\.com|jsdelivr|unpkg\.com|cdnjs/, f);
  }
});

test('the share page: its fonts and QR script are here, with their licences', () => {
  const page = read('play/index.html');
  for (const f of ['fonts/fredoka.woff2', 'fonts/outfit.woff2', 'js/qrcode.js']) { assert.ok(page.includes('/' + f), f); assert.ok(fs.existsSync(path.join(__dirname, f)), f); }
  for (const f of ['fredoka', 'outfit']) assert.strictEqual(fs.readFileSync(path.join(__dirname, `fonts/${f}.woff2`)).toString('latin1', 0, 4), 'wOF2');
  assert.match(read('fonts/OFL-LICENSE.txt'), /The Fredoka Project Authors[\s\S]*SIL OPEN FONT LICENSE[\s\S]*The Outfit Project Authors[\s\S]*SIL OPEN FONT LICENSE/);
  assert.match(read('js/qrcode.LICENSE.txt'), /MIT License[\s\S]*Kazuhiko Arase/);
  // The very file the page used to fetch from jsDelivr: same fingerprint as the one it was locked to.
  assert.strictEqual(crypto.createHash('sha384').update(read('js/qrcode.js')).digest('base64'), '8FWZA6BGMXhsfO+BLtrJK0We6gg5o1JyO8xQm6peWDEUs17ACA5ziE/NIAkl9z2k');
});

test('the QR script draws a code for a share link', () => {
  const qrcode = new Function(read('js/qrcode.js') + ';return qrcode')();
  const qr = qrcode(0, 'M'); qr.addData('https://www.pipdle.com/play/abc123xy'); qr.make();
  assert.match(qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true }), /^<svg [\s\S]*<path /);
});
