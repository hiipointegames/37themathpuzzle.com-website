// The practice puzzle on the home page: real rules, solvable rolls, true hints, no server calls,
// and a report plus a link to the Daily when it cannot start.
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { Game, helpFor, NAMES } = require('./js/practice');

const read = (f) => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\r\n/g, '\n'); // Windows checkouts
const ctx = {};
vm.createContext(ctx);
vm.runInContext(read('js/practice-rules.js') + ';this.R = PipdleRules; this.D = PipdleRolls;', ctx);
const rules = ctx.R, rolls = JSON.parse(JSON.stringify(ctx.D));
const html = read('index.html');

// Plays "4×4+2" by tapping dice and signs, the way a visitor does.
function play(g, answer) {
  for (const c of answer.replace(/ /g, '').replace(/-/g, '−')) {
    if (/\d/.test(c)) g.add({ d: g.dice().findIndex((n, i) => n === Number(c) && !g.used().includes(i)) });
    else g.add({ o: c });
  }
}

test('the rules file says where it came from, and holds plenty of different rolls', () => {
  assert.match(read('js/practice-rules.js'), /\/\/ app-commit: [0-9a-f]{7,}\n\/\/ source-files: src\/.+\n\/\/ source-sha256: [0-9a-f]{64}\n/);
  assert.ok(rolls.length >= 50);
  assert.strictEqual(new Set(rolls.map((r) => r.slice(0, 8).join())).size, rolls.length);
});

test('every roll is solved by its shown answer, by the real rules and by plain arithmetic', () => {
  rolls.forEach((r, n) => {
    const g = new Game(rules, rolls); g.n = n;
    const [eq, target] = helpFor(r).sol.split(' = ');
    play(g, eq);
    assert.strictEqual(g.judge().solved, true, helpFor(r).sol);
    assert.strictEqual(Number(target), r[7]);
    const js = eq.replace(/×/g, '*').replace(/−/g, '-');
    assert.match(js, /^[\d\s()+\-*]+$/);
    assert.strictEqual(Function(`return ${js}`)(), r[7]);
    assert.strictEqual(g.message(), `You hit ${r[7]} with all seven dice!`);
    assert.strictEqual(g.playing(), false);
  });
});

test('every "makes N" in the hints is true, and the hints use up the seven dice', () => {
  for (const r of rolls.slice(3)) {
    const h = helpFor(r), num = (s) => Function(`return ${s.replace(/×/g, '*').replace(/−/g, '-')}`)();
    const [, a, av] = h.hints[0].match(/^Start with (.+) makes (\d+)\.$/), [, b, bv] = h.hints[1].match(/^Then (.+)\. That makes (-?\d+)\.$/);
    assert.strictEqual(num(a), Number(av)); assert.strictEqual(num(a + b), Number(bv));
    const c = (h.hints[2].match(/^Finish with (.+)\.$/) || [, ''])[1];
    assert.strictEqual(num(a + b + c), r[7], h.hints.join(' '));
    assert.deepStrictEqual((a + b + c).match(/\d/g).map(Number).sort(), r.slice(0, 7).sort());
  }
});

test('a wrong total, a missing die or an open parenthesis is not a win, and the message says why', () => {
  const g = new Game(rules, rolls);          // 4 4 4 1 1 3 2 → 28
  play(g, '4×4+4×3');
  assert.strictEqual(g.message(), 'That makes 28. 3 dice left.');
  assert.strictEqual(g.playing(), true, 'the target without all seven dice is not a win');
  play(g, '+2+1+1');
  assert.match(g.message(), /That makes 32, but you need 28/);
  g.clear(); play(g, '(4+4');
  assert.strictEqual(g.message(), 'Keep going. 5 dice left.');
  play(g, ')^2');
  assert.strictEqual(g.message(), 'That makes 64. 4 dice left.');
  g.clear(); play(g, '4+4+4+1+1+(3+2');
  assert.strictEqual(g.message(), 'All seven used. Close your parentheses to finish.');
  assert.strictEqual(g.playing(), true, 'an open parenthesis is not a win');
});

test('all seven used but no total: the message names the real reason', () => {
  const g = new Game(rules, rolls);          // 4 4 4 1 1 3 2 → 28
  play(g, '4+4+4+3+2+1/1+');
  assert.strictEqual(g.message(), 'All seven used. Undo the sign at the end.');
  g.clear(); play(g, '4+4+4+3+2/(1-1)');
  assert.strictEqual(g.message(), 'That has no answer, for example because it divides by zero. Undo and try another way.');
});

test('a near miss is never rounded onto the target', () => {
  const near = new Game({ ...rules, evaluateEquation: () => ({ valid: true, result: 27.999 }) }, rolls);
  play(near, '4');
  assert.strictEqual(near.message(), 'That makes just under 28. 6 dice left.');
  const over = new Game({ ...rules, evaluateEquation: () => ({ valid: true, result: 28.001 }) }, rolls);
  play(over, '4+4+4+1+1+3+2');
  assert.strictEqual(over.message(), 'That makes just over 28, but you need 28. Undo and try another way.');
});

test('taps that make no sense are explained, a second sign replaces the first, a die works once', () => {
  const g = new Game(rules, rolls);
  g.add({ o: '+' }); assert.strictEqual(g.message(), 'Start with a die.');
  g.add({ d: 0 }); g.add({ d: 1 }); assert.match(g.message(), /Put a sign/);
  g.add({ o: ')' }); assert.match(g.message(), /no open parenthesis/);
  g.clear(); g.add({ o: '(' }); g.add({ o: ')' });
  assert.strictEqual(g.message(), 'Put a die before you close the parenthesis.', 'there is one open');
  g.clear(); g.add({ d: 0 });
  g.add({ o: '+' }); g.add({ o: '×' }); assert.strictEqual(g.text(), '4*');
  g.add({ d: 0 }); assert.strictEqual(g.text(), '4*');
  g.undo(); assert.strictEqual(g.text(), '4');
});

test('a number against parentheses multiplies, as in the game: 4(4 − 1) is 12', () => {
  const g = new Game(rules, rolls);
  play(g, '4(4-1)');
  assert.strictEqual(g.message(), 'That makes 12. 4 dice left.');
  play(g, '(1+2)');
  assert.strictEqual(g.message(), 'That makes 36. 2 dice left.');
});

test('hints come one at a time, Skip shows an answer, and rolls do not repeat until all were seen', () => {
  const g = new Game(rules, rolls), said = [];
  for (let i = 0; i < 4; i++) { g.hint(); said.push(g.message()); }
  assert.strictEqual(new Set(said).size, 3);
  g.skip(); assert.match(g.message(), /^One answer: /); assert.strictEqual(g.playing(), false);
  const seen = [g.n];
  for (let i = 1; i < rolls.length; i++) { g.next(); seen.push(g.n); }
  assert.strictEqual(new Set(seen).size, rolls.length);
  assert.deepStrictEqual(seen.slice(0, 3), [0, 1, 2]);
  g.next(); assert.ok(g.playing());
});

test('the first roll is already in the HTML, and the signs match', () => {
  const board = html.match(/<div class="board"[\s\S]*?<\/noscript>/)[0];
  assert.deepStrictEqual([...board.matchAll(/class="pd" data-n="(\d)" aria-label="Die showing (\d)"/g)].map((m) => { assert.strictEqual(m[1], m[2]); return Number(m[1]); }), rolls[0].slice(0, 7));
  assert.match(html, new RegExp(`id="t">${rolls[0][7]}<`));
  assert.ok(board.includes(helpFor(rolls[0]).first));
  assert.deepStrictEqual([...board.matchAll(/class="op" aria-label="([^"]+)">(.)</g)].map((m) => [m[2], m[1]]), Object.entries(NAMES));
});

test('the practice puzzle never talks to a server', () => {
  const code = read('js/practice.js') + read('js/practice-rules.js');
  assert.doesNotMatch(code, /fetch|XMLHttpRequest|sendBeacon|WebSocket|https?:|supabase|localStorage|cookie|import\(/i);
});

// Runs js/report.js and js/home.js's watchdog alone, with a pretend page.
function watchdog(host, ready, error) {
  const el = () => ({ hidden: false, dataset: {} }), els = { board: el(), off: { ...el(), hidden: true }, on: el(), msg: el() }, sent = [], onload = [];
  if (ready) els.board.dataset.ready = '1';
  const w = { location: { hostname: host }, document: { getElementById: (i) => els[i] }, navigator: { userAgent: 'test' }, console: { error() {} }, crypto: globalThis.crypto,
    Uint8Array, fetch: (u, o) => { sent.push([u, o]); return Promise.resolve(); }, addEventListener: (_, f) => onload.push(f), pipdlePracticeError: error };
  w.window = w; vm.createContext(w);
  vm.runInContext(read('js/report.js'), w);
  vm.runInContext(read('js/home.js').match(/\(function watchdog\(\)[\s\S]*?\n\}\)\(\);/)[0], w);
  onload.forEach((f) => f());
  return { els, sent, w };
}

test('ALERT: when practice cannot start on the live site, it is reported once and the Daily link appears', () => {
  const { els, sent, w } = watchdog('www.pipdle.com', false, new Error('boom'));
  assert.strictEqual(els.off.hidden, false); assert.strictEqual(els.on.hidden, true);
  assert.match(html.match(/<p id="off"[\s\S]*?<\/p>/)[0], /href="\/game">Play the Daily</);
  w.pipdlePracticeFailed(new Error('again'));
  assert.strictEqual(sent.length, 1, 'once per visit');
  assert.match(sent[0][0], /^https:\/\/[^/]+\.sentry\.io\/api\/\d+\/envelope\//);
  const [head, item, event] = sent[0][1].body.split('\n').map((l) => JSON.parse(l));
  assert.match(head.event_id, /^[0-9a-f]{32}$/); assert.strictEqual(item.type, 'event'); assert.strictEqual(event.event_id, head.event_id);
  assert.strictEqual(event.exception.values[0].value, 'home-practice-puzzle: boom');
});

test('ALERT: a part of the home page that breaks is reported, and the parts after it still run', () => {
  const { w, sent } = watchdog('www.pipdle.com', true);
  const code = read('js/home.js');
  vm.runInContext(code.slice(code.indexOf('function safe('), code.indexOf("part('home-demo'")), w);
  vm.runInContext("part('home-demo', function () { throw new Error('a'); }); part('home-scrolling', function () { window.ran = true; }); safe('home-galaxy', function () { throw new Error('b'); })();", w);
  assert.strictEqual(w.ran, true);
  assert.deepStrictEqual(sent.map((s) => JSON.parse(s[1].body.split('\n')[2]).tags.feature), ['home-demo', 'home-galaxy']);
  assert.deepStrictEqual([...code.matchAll(/^part\('([\w-]+)'/gm)].map((m) => m[1]), ['home-demo', 'home-scrolling', 'home-galaxy']);
});

test('a report says which page, but never a shared code or anything after a "?"', () => {
  const url = (pathname) => { const { w, sent } = watchdog('www.pipdle.com', true); w.location.pathname = pathname; w.pipdleReport('x', 'y'); return JSON.parse(sent[0][1].body.split('\n')[2]).request.url; };
  assert.strictEqual(url('/play/abc123xy'), 'https://www.pipdle.com/play/');
  assert.strictEqual(url('/glossary/'), 'https://www.pipdle.com/glossary/');
});

test('no report when practice works, and none from a preview address', () => {
  const ok = watchdog('www.pipdle.com', true);
  assert.strictEqual(ok.sent.length, 0); assert.strictEqual(ok.els.off.hidden, true);
  const preview = watchdog('127.0.0.1', false);
  assert.strictEqual(preview.sent.length, 0); assert.strictEqual(preview.els.off.hidden, false);
});
