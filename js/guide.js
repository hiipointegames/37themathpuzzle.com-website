// Everything that moves on a guide page: the step-by-step sum, the parentheses toy, the quiz, and the
// reading progress. Shared by every guide; the sums come from the guide's own data.js (GUIDE).
// The first state of each part is already in the HTML. If something here fails, js/report.js tells us.
'use strict';

(() => {
  const $ = (i) => document.getElementById(i), $$ = (s) => [...document.querySelectorAll(s)];
  const show = (t) => ({ '*': '×', '/': '÷', '-': '−' }[t] || t);
  const split = (eq) => eq.match(/\d+[gbr]?|./g);
  const val = (eq) => { const a = split(eq); let i = 0; const atom = () => { const x = a[i++]; if (x !== '(') return parseInt(x, 10); const v = sum(); i++; return v; }, pow = () => { const b = atom(); if (a[i] !== '^') return b; i++; return b ** pow(); }, prod = () => { let v = pow(); while (a[i] === '*' || a[i] === '/') v = a[i++] === '*' ? v * pow() : v / pow(); return v; }, sum = () => { let v = prod(); while (a[i] === '+' || a[i] === '-') v = a[i++] === '+' ? v + prod() : v - prod(); return v; }; return sum(); };
  // "5g" is a green die. A plain 1 to 6 is a white die when asDie is set. Anything else is a written number.
  const COLOR = { g: 'green', b: 'blue', r: 'red' };
  const die = (t) => { const c = COLOR[t[1]]; return `<i class="die${c ? ' ' + c : ''}" role="img" aria-label="${c ? c + ' ' : ''}${t[0]}" data-n="${t[0]}"></i>`; };
  const tok = (t, asDie) => (!/\d/.test(t) ? `<span>${show(t)}</span>` : /[gbr]/.test(t) || (asDie && !GUIDE.plain && /^[1-6]$/.test(t)) ? die(t) : `<b class="num">${t}</b>`);
  const line = (eq, asDie, hot = []) => { const a = split(eq); let h = ''; a.forEach((t, i) => { if (hot.some((r) => r[0] === i)) h += '<span class="hot">'; h += tok(t, asDie); if (hot.some((r) => r[1] === i)) h += '</span>'; }); return h; };

  /* 1. step through a sum */
  const stepper = () => {
    let s = 0; const step = () => { const x = GUIDE.steps[s], end = s === GUIDE.steps.length - 1; $('sname').textContent = x.name; $('seq').innerHTML = line(x.eq, s === 0, x.hot); $('ssay').textContent = x.say; $('snext').textContent = end ? 'Start again' : 'Next step'; $('sback').disabled = s === 0; };
    $('snext').onclick = () => { s = (s + 1) % GUIDE.steps.length; step(); }; $('sback').onclick = () => { s--; step(); }; step();
  };

  /* 2. move the parentheses */
  const parentheses = () => {
    const toy = (k) => { const x = GUIDE.toy[k]; $('ptot').textContent = show(String(val(x.eq)).replace('-', '−')); $('peq').innerHTML = line(x.eq, true); $('psay').textContent = x.say; $$('#ppick button').forEach((b, i) => b.setAttribute('aria-pressed', i === k)); };
    GUIDE.toy.forEach((x, k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = split(x.eq).map(show).join(' ').replace(/\( /g, '(').replace(/ \)/g, ')'); b.onclick = () => toy(k); $('ppick').append(b); }); toy(0);
  };

  /* 3. quiz */
  const quiz = () => {
    let q = 0, score = 0; const ask = () => { const x = GUIDE.quiz[q], right = x.right || val(x.eq); $('qn').textContent = `Question ${q + 1} of ${GUIDE.quiz.length}`; $('qq').innerHTML = line(x.eq, true) + (x.right ? '' : '<span>= ?</span>'); $('qask').hidden = !x.ask; $('qask').textContent = x.ask || ''; $('qs').textContent = ''; $('qnext').hidden = true;
      $('qa').replaceChildren(...(x.right ? ['Yes', 'No'] : [right, x.no].sort((a, b) => (q % 2 ? a - b : b - a))).map((v) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = v; b.onclick = () => { const ok = v === right; score += ok; $$('#qa button').forEach((o) => { o.disabled = true; o.className = o.textContent === String(right) ? 'good' : o === b ? 'bad' : ''; }); $('qs').textContent = ok ? 'Right! ' + x.why : `${x.trap} The answer is ${right}. ${x.why}`; $('qnext').hidden = false; $('qnext').textContent = q + 1 < GUIDE.quiz.length ? 'Next question' : 'See your score'; $('qnext').focus({ preventScroll: true }); }; return b; })); };
    $('qnext').onclick = () => { if (q === GUIDE.quiz.length) { q = 0; score = 0; return ask(); } q++; if (q < GUIDE.quiz.length) return ask(); $('qn').textContent = 'Your score'; $('qq').innerHTML = `<b class="num">${score} out of ${GUIDE.quiz.length}</b>`; $('qa').replaceChildren(); $('qask').hidden = true; $('qs').textContent = score === GUIDE.quiz.length ? 'Perfect score!' : 'Have another go. The answers are all in this guide.'; $('qnext').textContent = 'Try again'; }; ask();
  };

  /* reading progress + section highlight */
  const reading = () => {
    const chips = $$('.chips a'), secs = chips.map((a) => $(a.hash.slice(1))), prog = document.querySelector('.prog'), art = document.querySelector('article'); let cur = -1, t = 0;
    const on = () => { t = 0; const H = innerHeight, r = art.getBoundingClientRect(); prog.style.transform = `scaleX(${Math.min(1, Math.max(0, -r.top / (r.height - H)))})`; let k = -1; secs.forEach((x, i) => { if (x.getBoundingClientRect().top < 190) k = i; }); if (k === cur) return; cur = k; const u = chips[0].closest('ul'); chips.forEach((a, i) => { a.classList.toggle('on', i === k); if (i === k) { a.setAttribute('aria-current', 'true'); u.scrollLeft = a.parentElement.offsetLeft - u.clientWidth / 2 + 40; } else a.removeAttribute('aria-current'); }); if (k < 0) u.scrollLeft = 0; };
    addEventListener('scroll', () => { t = t || requestAnimationFrame(on); }, { passive: true }); addEventListener('resize', on); on();
  };

  try {
    if (GUIDE.steps) stepper();
    if (GUIDE.toy) parentheses();
    if (GUIDE.quiz) quiz();
    reading();
  } catch (e) {
    window.pipdleReport('guide-page', e);
  }
})();
