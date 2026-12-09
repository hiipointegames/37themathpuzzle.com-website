// pipdle.com home page behaviour. Everything here is an extra on top of plain HTML:
// with JavaScript off, every fact, rule and answer is still on the page.
//   1. "Try a roll": swaps between the solved example rolls in #demo-rolls.
//   2. The pip swirl: a slow galaxy of dice pips behind the hero (canvas 2D, no library).
//      It starts after the page has loaded, caps its frame rate and resolution, stops when
//      off screen or in a hidden tab, and never runs for people who have reduce motion on.
//      (No on-screen Pause button: Bryce's call, 2026-12-07.)
'use strict';

(function demo() {
  var box = document.getElementById('demo');
  var data = document.getElementById('demo-rolls');
  if (!box || !data) return;
  var rolls = JSON.parse(data.textContent);
  var i = 0;
  var PIPS = { 1: ['mc'], 2: ['tl', 'br'], 3: ['tl', 'mc', 'br'], 4: ['tl', 'tr', 'bl', 'br'],
    5: ['tl', 'tr', 'mc', 'bl', 'br'], 6: ['tl', 'tr', 'ml', 'mr', 'bl', 'br'] };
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
    PIPS[n].forEach(function (p) { var e = document.createElement('i'); e.className = p; s.appendChild(e); });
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

(function swirl() {
  var canvas = document.getElementById('pips');
  if (!canvas || !canvas.getContext) return;
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var saveData = navigator.connection && navigator.connection.saveData;
  if (mq.matches || saveData) return;

  var ctx = canvas.getContext('2d');
  var COLORS = ['#f6f3ec', '#f6f3ec', '#f6f3ec', '#34d399', '#60a5fa', '#f87171', '#f5c84c'];
  var pips = [], w = 0, h = 0, dpr = 1, raf = 0, last = 0, t = 0;
  var running = false, paused = false, visible = true;

  function build() {
    var rect = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    w = rect.width; h = rect.height;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = w < 700 ? 380 : 820;
    pips = [];
    for (var k = 0; k < n; k++) {
      var arm = k % 3;                                   // three spiral arms
      var d = Math.pow(Math.random(), 0.7);              // distance from the centre, 0..1
      pips.push({
        a: arm * (Math.PI * 2 / 3) + d * 4.2 + (Math.random() - 0.5) * 0.7,
        d: d,
        s: 0.6 + Math.random() * 1.8,
        c: COLORS[(Math.random() * COLORS.length) | 0],
        o: 0.25 + Math.random() * 0.6,
      });
    }
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < 33) return;                         // about 30 fps is plenty for a slow drift
    last = now; t += 0.0016;
    ctx.clearRect(0, 0, w, h);
    var cx = w / 2, cy = h * 0.46, R = Math.max(w, h) * 0.62;
    for (var k = 0; k < pips.length; k++) {
      var p = pips[k];
      var a = p.a + t * (1.4 - p.d);                     // inner pips turn faster
      ctx.globalAlpha = p.o * (1 - p.d * 0.55);
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * p.d * R, cy + Math.sin(a) * p.d * R * 0.42, p.s, 0, 6.2832);
      ctx.fill();
    }
  }
  function sync() {
    var go = visible && !paused && !document.hidden;
    if (go && !running) { running = true; canvas.classList.add('on'); raf = requestAnimationFrame(frame); }
    if (!go && running) { running = false; cancelAnimationFrame(raf); }
  }
  function start() {
    build();
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; sync(); }).observe(canvas);
    document.addEventListener('visibilitychange', sync);
    var rz; window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(build, 200); });
    mq.addEventListener && mq.addEventListener('change', function () { if (mq.matches) { paused = true; sync(); } });
    sync();
  }
  // Start only after the page has painted, so the swirl never delays the headline.
  function later() { (window.requestIdleCallback || setTimeout)(start, { timeout: 1500 }); }
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later);
})();
