// pipdle.com home page behavior. Everything here is an extra on top of plain HTML:
// with JavaScript off, every fact, rule and answer is still on the page.
//   1. Practice puzzle watchdog: if js/practice.js did not start, or crashed, report it to us and
//      show a link to the Daily.
//   2. "Try a roll": swaps between the solved example rolls in #demo-rolls.
//   3. Scrolling: progress line, the highlighted section in the menu, the sky, the floating dice,
//      and pictures far down the page load only when they are near.
//   4. The galaxy: pips and real dice on orbits (canvas 2D, no library). It caps its frame rate and
//      resolution, stops when off screen or in a hidden tab, and stands still for people who have
//      reduce motion or data saver on.
'use strict';

(function watchdog() {
  // Sentry's address for browser errors. It is public by design (it can only receive reports) and
  // is the same one the game uses. Reports go out from the live site only, once per visit.
  var TO = 'https://o4511536553066496.ingest.us.sentry.io/api/4511536602808320/envelope/?sentry_version=7&sentry_key=1a5b9d2e0ccc95b931a70d9aed74dd1b';
  var LIVE = 'www.pipdle.com', sent = false;
  window.pipdlePracticeFailed = function (err) {
    var off = document.getElementById('off');
    if (off) { off.hidden = false; document.getElementById('on').hidden = true; document.getElementById('msg').hidden = true; }
    if (sent) return; sent = true;
    var what = String((err && err.message) || err).slice(0, 300);
    if (location.hostname !== LIVE) { console.error('Practice puzzle failed (not reported from here):', what); return; }
    var id = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
    var event = { event_id: id, timestamp: Date.now() / 1000, platform: 'javascript', level: 'error', environment: 'website',
      tags: { feature: 'home-practice-puzzle' }, fingerprint: ['home-practice-puzzle'], request: { url: 'https://' + LIVE + '/', headers: { 'User-Agent': navigator.userAgent } },
      exception: { values: [{ type: 'PracticePuzzleFailed', value: what }] } };
    fetch(TO, { method: 'POST', keepalive: true, body: [{ event_id: id }, { type: 'event' }, event].map(JSON.stringify).join('\n') }).catch(function () {});
  };
  addEventListener('load', function () {
    var board = document.getElementById('board');
    if (board && !board.dataset.ready) window.pipdlePracticeFailed(window.pipdlePracticeError || 'a script did not load');
  });
})();

(function demo() {
  var box = document.getElementById('demo');
  var data = document.getElementById('demo-rolls');
  if (!box || !data) return;
  var rolls = JSON.parse(data.textContent);
  var i = 0;
  var diceEl = box.querySelector('.dice');
  var targetEl = box.querySelector('.target b');
  var sol = box.querySelector('.demo-solution');
  var solEq = sol.querySelector('.eq');
  var showBtn = box.querySelector('[data-act="show"]');

  function die(n) {
    var s = document.createElement('span');
    s.className = 'die';
    s.setAttribute('role', 'img');
    s.setAttribute('aria-label', String(n));
    return s;
  }
  function render() {
    var r = rolls[i];
    diceEl.replaceChildren.apply(diceEl, r.dice.map(die));
    targetEl.textContent = r.target;
    solEq.textContent = r.solution + ' = ' + r.target;
    setSolution(false);
  }
  // The button names what it will do next: "Show a solution" while hidden, "Hide solution" while shown.
  function setSolution(show) {
    sol.hidden = !show;
    showBtn.textContent = show ? 'Hide solution' : 'Show a solution';
    showBtn.setAttribute('aria-expanded', String(show));
  }
  box.querySelector('[data-act="roll"]').addEventListener('click', function () {
    i = (i + 1) % rolls.length;
    render();
  });
  showBtn.addEventListener('click', function () {
    setSolution(sol.hidden);
  });
})();

(function scrolling() {
  var root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)');
  // Pictures in sections far below wait: .far hides them until the section is near.
  var near = new IntersectionObserver(function (list) {
    list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove('far'); near.unobserve(e.target); } });
  }, { rootMargin: '900px' });
  document.querySelectorAll('main section').forEach(function (s) { s.classList.add('far'); near.observe(s); });

  var links = [].slice.call(document.querySelectorAll('.chips a')), secs = links.map(function (a) { return document.querySelector(a.hash); });
  var prog = document.querySelector('.prog'), sky = document.querySelector('.sky'), dice = [].slice.call(document.querySelectorAll('.flt'));
  var list = document.querySelector('.chips ul'), cur = -1, tick = 0;
  function update() {
    tick = 0;
    var y = scrollY, H = innerHeight, max = Math.max(1, root.scrollHeight - H), k = -1, best = -1e9;
    prog.style.transform = 'scaleX(' + Math.min(1, y / max) + ')';
    secs.forEach(function (s, i) { var t = s.getBoundingClientRect().top - 180; if (t <= 0 && t > best) { best = t; k = i; } });
    if (k !== cur) {
      cur = k;
      links.forEach(function (a, i) { a.classList.toggle('on', i === k); if (i === k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      list.scrollLeft = k < 0 ? 0 : links[k].parentElement.offsetLeft - list.clientWidth / 2 + 40;
    }
    if (still.matches) return;
    sky.style.transform = 'translate3d(0,' + (-y / max * 10) + 'vh,0)';
    dice.forEach(function (f) {
      var b = f.parentElement.getBoundingClientRect();
      if (b.bottom < -200 || b.top > H + 200) return;
      var m = H / 2 - (b.top + f.offsetTop);
      f.style.transform = 'translate3d(0,' + (-m * f.dataset.s).toFixed(1) + 'px,0) rotate(' + (m / H * f.dataset.r).toFixed(1) + 'deg)';
    });
  }
  addEventListener('scroll', function () { tick = tick || requestAnimationFrame(update); }, { passive: true });
  addEventListener('resize', update);
  update();
})();

(function galaxy() {
  const cv = document.getElementById('pips'), gal = document.getElementById('galaxy');
  if (!cv || !cv.getContext) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)'), saver = navigator.connection && navigator.connection.saveData;
  const x = cv.getContext('2d'), COL = ['#fff', '#fff', '#1ff0ff', '#ff6bdf', '#ffdc3a', '#27ff9e', '#8fc4ff'];
  const names = ['h-white', 'h-blue', 'h-red', 'h-green', 'h-white2', 'h-red2'], pic = names.map(() => new Image());
  // sp: how far the visitor has scrolled through the galaxy, 0 to 1. Scrolling opens it up.
  let w = 0, h = 0, pips = [], run = 0, last = 0, t = 0, sp = 0, loaded = false;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const orb = Array.from({ length: 17 }, (_, i) => ({ r: [.36, .62, .92][i % 3] + rnd() * .1, a: i * 2.4, s: [.1, .125, .16][i % 3] * (.72 + rnd() * .5), k: i % 6, v: (rnd() - .5) * 1.6 }));
  const size = () => { const b = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); w = b.width; h = b.height; cv.width = w * d; cv.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); seed = 7;
    pips = Array.from({ length: w < 700 ? 900 : 2200 }, (_, k) => { const d = Math.pow(rnd(), .7); return { a: k % 3 * 2.0944 + d * 4.2 + (rnd() - .5) * .7, d, s: .5 + rnd() * 1.7, c: COL[rnd() * 7 | 0], o: .3 + rnd() * .7 }; }); };
  const paint = () => { x.clearRect(0, 0, w, h); const ph = w <= 820, e = sp, cx = ph ? w / 2 : w * (.75 - e * .02), cy = ph ? h * .3 : h * .54, R = (ph ? w * .56 : Math.min(w * .34, h * .62)) * (.72 + e * .5), tilt = .3 + e * .34, tw = t + e * 2.2;
    const gl = x.createRadialGradient(cx, cy, 0, cx, cy, R * 1.05); gl.addColorStop(0, 'rgba(255,236,170,.95)'); gl.addColorStop(.12, 'rgba(255,190,70,.6)'); gl.addColorStop(.34, 'rgba(255,90,200,.24)'); gl.addColorStop(.65, 'rgba(60,90,255,.14)'); gl.addColorStop(1, 'rgba(20,10,60,0)');
    x.save(); x.translate(0, cy * (1 - (tilt + .25))); x.scale(1, tilt + .25); x.fillStyle = gl; x.fillRect(0, 0, w, h / (tilt + .25) * 1.5); x.restore();
    for (const p of pips) { const a = p.a + tw * (1.5 - p.d); x.globalAlpha = p.o * (1 - p.d * .5); x.fillStyle = p.c; x.beginPath(); x.arc(cx + Math.cos(a) * p.d * R * 1.25, cy + Math.sin(a) * p.d * R * 1.25 * tilt, p.s, 0, 6.2832); x.fill(); } x.globalAlpha = 1;
    const put = (im, px, py, s, r) => { if (!im.complete || !im.naturalWidth) return; x.save(); x.translate(px, py); x.rotate(r); x.drawImage(im, -s / 2, -s / 2 * im.height / im.width, s, s * im.height / im.width); x.restore(); };
    const L = orb.map((o) => { const a = o.a + tw * (.9 - o.r * .45), z = Math.sin(a); return { z, im: pic[o.k], px: cx + Math.cos(a) * o.r * R, py: cy + z * o.r * R * tilt, s: R * o.s * 1.7 * (1 + z * .32), r: a * .25 + tw * o.v }; }).sort((p, q) => p.z - q.z);
    L.filter((o) => o.z < 0).forEach((o) => put(o.im, o.px, o.py, o.s, o.r)); put(pic[0], cx, cy - R * .02, R * (.52 + e * .08), Math.sin(t * .8) * .06); L.filter((o) => o.z >= 0).forEach((o) => put(o.im, o.px, o.py, o.s, o.r)); };
  const place = () => { const r = gal.getBoundingClientRect(); sp = Math.min(1, Math.max(0, (innerHeight - r.top) / r.height)); };
  const loop = (n) => { if (!run) return; requestAnimationFrame(loop); if (n - last < 24) return; t += Math.min(n - last, 60) * .00011; last = n; place(); paint(); };
  const io = new IntersectionObserver((e) => {
    const seen = e[e.length - 1].isIntersecting && !document.hidden;
    if (seen && !loaded) { loaded = true; size(); pic.forEach((p, i) => { p.onload = paint; p.src = '/img/' + names[i] + '.webp'; }); }
    if (seen && !run && !still.matches && !saver) { run = 1; requestAnimationFrame(loop); }
    if (!seen) run = 0; else if (!run) paint();
  }, { rootMargin: '200px' });
  io.observe(cv);
  addEventListener('resize', () => { if (loaded) { size(); paint(); } });
  document.addEventListener('visibilitychange', () => { io.unobserve(cv); io.observe(cv); });
})();
