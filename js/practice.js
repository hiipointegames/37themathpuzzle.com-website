// The practice puzzle on the home page. It runs entirely in the browser: no account, no server
// call, nothing saved. The rules and the rolls come from js/practice-rules.js, which is copied
// from the game (tools/build-practice-rules.mjs). The board is already in the HTML with the first
// roll on it; this file makes it work. If it cannot start, js/home.js reports it and shows a link
// to the Daily instead.
'use strict';

(function (root) {
  var NAMES = { '+': 'plus', '−': 'minus', '×': 'times', '÷': 'divided by', '^': 'to the power of', '(': 'open parenthesis', ')': 'close parenthesis' };
  var ASCII = { '−': '-', '×': '*', '÷': '/' };
  var KEYS = { '*': '×', x: '×', X: '×', '/': '÷', '-': '−' };
  // Hand-written help for the first three rolls. The other rolls get theirs from their answer (helpFor).
  var HELP = {
    '4,4,4,1,1,3,2,28': { first: 'Good first move: 4 × 4 makes 16.', hints: ['Start big: 4 × 4 makes 16.', 'Now add 4 × 3. That is already 28.', 'Use up the rest without changing the total: + 2 − 1 − 1.'], sol: '4 × 4 + 4 × 3 + 2 − 1 − 1 = 28' },
    '5,3,3,3,1,1,6,18': { first: 'Good first move: 6 + 5 makes 11.', hints: ['Adding is enough here. Start with 6 + 5.', 'Add all three 3s. That makes 20.', 'Two too many, and you have two 1s left.'], sol: '6 + 5 + 3 + 3 + 3 − 1 − 1 = 18' },
    '5,5,6,4,5,2,5,30': { first: 'Good first move: 5 × 6 makes 30.', hints: ['5 × 6 is already 30. The other dice must add nothing.', 'Make a zero: (5 − 5).', 'Multiply that zero by everything left: × (5 + 4 + 2).'], sol: '5 × 6 + (5 − 5) × (5 + 4 + 2) = 30' },
  };
  // Two decimals, but never rounded onto the target: 27.999 must not read "That makes 28, but you need 28".
  var say = function (v, target) { var r = Math.round(v * 100) / 100; return r === target && v !== target ? (v < target ? 'just under ' : 'just over ') + target : String(r); };
  var pretty = function (s) { return s.replace(/-/g, '−').replace(/([+−×÷])/g, ' $1 ').trim(); };

  // A roll's answer is "a×b" pairs, then dice to add, then dice to take away. Reveal it in three parts.
  function helpFor(roll) {
    var known = HELP[roll.slice(0, 8).join()];
    if (known) return known;
    var parts = roll[8].replace(/-/g, '+-').split('+'), n = parts[0].indexOf('×') > 0 ? 1 : 2;
    var val = function (p) { return p.split('×').reduce(function (a, b) { return a * b; }, 1); };
    var total = function (k) { return parts.slice(0, k).reduce(function (s, p) { return s + val(p); }, 0); };
    var show = function (list) { return pretty(list.map(function (p) { return p[0] === '-' ? p : '+' + p; }).join('')); };
    var mid = Math.max(n + 1, Math.ceil((n + parts.length) / 2));
    var start = pretty(parts.slice(0, n).join('+')) + ' makes ' + total(n) + '.';
    return {
      first: 'Good first move: ' + start,
      hints: ['Start with ' + start, 'Then ' + show(parts.slice(n, mid)) + '. That makes ' + total(mid) + '.',
        parts.length > mid ? 'Finish with ' + show(parts.slice(mid)) + '.' : 'That is all seven dice.'],
      sol: pretty(roll[8]) + ' = ' + roll[7],
    };
  }

  function Game(rules, rolls, random) {
    this.rules = rules; this.rolls = rolls; this.random = random || Math.random; this.n = 0; this.seen = [0]; this.reset();
  }
  Game.prototype = {
    reset: function () { this.toks = []; this.hints = 0; this.shown = false; this.warn = ''; },
    dice: function () { return this.rolls[this.n].slice(0, 7); },
    target: function () { return this.rolls[this.n][7]; },
    used: function () { return this.toks.filter(function (t) { return t.d !== undefined; }).map(function (t) { return t.d; }); },
    // The equation as the game's own rules read it.
    text: function () { var d = this.dice(); return this.toks.map(function (t) { return t.d === undefined ? ASCII[t.o] || t.o : d[t.d]; }).join(''); },
    judge: function () {
      var eq = this.text(), used = this.used(), v = eq ? this.rules.evaluateEquation(eq, used) : { valid: false, result: null };
      return { result: v.valid ? v.result : null, solved: this.rules.isSubmittableSolution({ valid: v.valid, result: v.result, usedDiceIndices: used,
        challengeRulesMet: true, draftErrors: this.rules.collectDraftErrors(eq, used), target: this.target() }) };
    },
    depth: function () { return this.toks.reduce(function (k, t) { return k + (t.o === '(' ? 1 : t.o === ')' ? -1 : 0); }, 0); },
    playing: function () { return !this.shown && !this.judge().solved; },
    add: function (tok) {
      if (!this.playing() || (tok.d !== undefined && this.used().indexOf(tok.d) >= 0)) return;
      var toks = this.toks, last = toks[toks.length - 1], closed = last && (last.d !== undefined || last.o === ')');
      var depth = this.depth();
      this.hints = 0; this.warn = '';
      // Like the game, 4( and )( and )4 mean ×. Only two dice side by side need a sign.
      if (tok.d !== undefined || tok.o === '(') { if (tok.d !== undefined && last && last.d !== undefined) this.warn = 'Put a sign like + or × in between first.'; }
      else if (tok.o === ')') { if (depth < 1) this.warn = 'There is no open parenthesis to close yet.'; else if (!closed) this.warn = 'Put a die before you close the parenthesis.'; }
      else if (!closed) { if (last && last.o !== '(') { this.toks = toks.slice(0, -1).concat([tok]); return; } this.warn = 'Start with a die.'; }
      if (!this.warn) this.toks = toks.concat([tok]);
    },
    undo: function () { this.toks = this.toks.slice(0, -1); this.hints = 0; this.warn = ''; },
    clear: function () { this.toks = []; this.hints = 0; this.warn = ''; },
    hint: function () { this.hints = Math.min(this.hints + 1, 3); this.warn = ''; },
    skip: function () { this.shown = true; this.warn = ''; },
    next: function () {
      // The three rolls with hand-written help come first, then the others at random without a repeat.
      if (this.seen.length === this.rolls.length) this.seen = [];
      var left = [], i; for (i = 0; i < this.rolls.length; i++) if (this.seen.indexOf(i) < 0) left.push(i);
      this.n = left[0] < 3 ? left[0] : left[Math.floor(this.random() * left.length) % left.length];
      this.seen.push(this.n); this.reset();
    },
    message: function () {
      var help = helpFor(this.rolls[this.n]), j = this.judge(), left = 7 - this.used().length, dice = left + (left === 1 ? ' die' : ' dice') + ' left.';
      if (j.solved) return 'You hit ' + this.target() + ' with all seven dice!';
      if (this.warn) return this.warn;
      if (this.shown) return 'One answer: ' + help.sol;
      if (this.hints) return help.hints[this.hints - 1];
      if (!this.toks.length) return help.first;
      if (left) return j.result === null ? 'Keep going. ' + dice : 'That makes ' + say(j.result, this.target()) + '. ' + dice;
      if (j.result !== null) return 'That makes ' + say(j.result, this.target()) + ', but you need ' + this.target() + '. Undo and try another way.';
      if (this.depth() > 0) return 'All seven used. Close your parentheses to finish.';
      var last = this.toks[this.toks.length - 1];
      if (last.d === undefined && last.o !== ')') return 'All seven used. Undo the sign at the end.';
      return 'That has no answer, for example because it divides by zero. Undo and try another way.';
    },
  };

  function start(doc) {
    var $ = function (id) { return doc.getElementById(id); }, board = $('board'), g = new Game(root.PipdleRules, root.PipdleRolls);
    var dice = [].slice.call($('dice').children), ops = [].slice.call($('ops').children);
    // Movement (the same as in the game): short, once, and none for people who ask for less motion.
    var calm = function () { return !root.matchMedia || root.matchMedia('(prefers-reduced-motion: reduce)').matches; };
    var play = function (el, name) { if (calm() || !el.offsetWidth) return; el.classList.remove(name); void el.offsetWidth; el.classList.add(name); };
    var fly = function (from, piece) {
      if (!from || !piece || !piece.animate) return;
      var to = piece.getBoundingClientRect(); if (!to.width) return;
      piece.animate([{ transformOrigin: '0 0', transform: 'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px) scale(' + from.width / to.width + ')' }, { transformOrigin: '0 0', transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.2,.8,.2,1)' });
    };
    var move = function (was, count) {
      var n = g.toks.length, last = g.toks[n - 1], full = g.used().length === 7;
      if (!was && g.playing()) { board.classList.remove('hop'); play($('dice'), 'rolled'); return; }
      if (n === count + 1 && last.d !== undefined && !calm()) fly(dice[last.d].getBoundingClientRect(), $('eq').lastElementChild);
      if (was && g.judge().solved) { $('dice').classList.remove('rolled'); play(board, 'hop'); play(doc.querySelector('.tgt'), 'burst'); }
      else if (n !== count && full && g.judge().result !== null) play($('eq'), 'off-target');
    };
    var draw = function () {
      var d = g.dice(), used = g.used(), playing = g.playing();
      $('t').textContent = g.target(); $('msg').textContent = g.message(); $('on').hidden = !playing; $('won').hidden = playing;
      dice.forEach(function (b, i) {
        var gone = used.indexOf(i) >= 0;
        b.dataset.n = d[i]; b.setAttribute('aria-label', 'Die showing ' + d[i] + (gone ? ', used' : ''));
        // aria-disabled, not disabled: a used die keeps the keyboard focus.
        if (gone || !playing) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
      });
      var eq = $('eq'); eq.textContent = '';
      if (!g.toks.length) { eq.appendChild(doc.createElement('em')).textContent = 'Your equation goes here'; return; }
      g.toks.forEach(function (t) {
        var e = eq.appendChild(doc.createElement(t.d === undefined ? 'span' : 'i'));
        if (t.d === undefined) e.textContent = t.o; else { e.dataset.n = d[t.d]; e.setAttribute('role', 'img'); e.setAttribute('aria-label', d[t.d]); }
      });
    };
    // Every tap goes through here, so a crash is reported and the visitor still gets a way to play.
    var act = function (fn) {
      return function (ev) {
        try {
          var was = g.playing(), count = g.toks.length; fn(ev); draw();
          try { move(was, count); } catch (e) { /* movement is decoration: the tap already worked */ }
          if (was && !g.playing()) $('won').querySelector('a').focus({ preventScroll: true });
          if (!was && g.playing()) dice[0].focus({ preventScroll: true });
        } catch (e) { if (root.pipdlePracticeFailed) root.pipdlePracticeFailed(e); }
      };
    };
    dice.forEach(function (b, i) { b.addEventListener('click', act(function () { g.add({ d: i }); })); });
    ops.forEach(function (b) { b.addEventListener('click', act(function () { g.add({ o: b.textContent }); })); });
    ['undo', 'clear', 'hint', 'skip', 'next'].forEach(function (k) { $(k).addEventListener('click', act(function () { g[k](); })); });
    // Keyboard: with the focus anywhere on the board, type the equation.
    board.addEventListener('keydown', function (ev) {
      if (ev.ctrlKey || ev.metaKey || ev.altKey || !g.playing()) return;
      var k = KEYS[ev.key] || ev.key, d = g.dice(), used = g.used();
      if (/^[1-6]$/.test(k)) { for (var i = 0; i < 7; i++) if (d[i] === Number(k) && used.indexOf(i) < 0) { act(function () { g.add({ d: i }); })(); break; } }
      else if (NAMES[k]) act(function () { g.add({ o: k }); })();
      else if (k === 'Backspace') act(function () { g.undo(); })();
      else return;
      ev.preventDefault();
    });
    draw(); board.dataset.ready = '1';
  }

  if (typeof module === 'object' && module.exports) module.exports = { Game: Game, helpFor: helpFor, NAMES: NAMES };
  else try { start(root.document); } catch (e) { root.pipdlePracticeError = e; }
})(typeof window === 'undefined' ? globalThis : window);
