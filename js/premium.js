// The Premium page: who is looking, the theme picker and the calendar. The page works without this file
// (it then shows what a visitor sees). premium.test.js checks it.
'use strict';

const PremiumPage = (function () {
  const DAY = 864e5, WEEK = 7 * DAY, RENEWAL_GRACE = 6e5;
  // First replayable day of each level, checked in the live database on 2026-12-23.
  const FIRST = { Challenge: Date.UTC(2026, 3, 24), Easy: Date.UTC(2026, 8, 1), Expert: Date.UTC(2026, 8, 2) };

  // The game at /game shares this address, so it leaves two notes in the browser that this page may read: who is
  // signed in, and the last Premium answer from the server (src/premium/entitlement.js in the app; same rules here).
  // Anything missing, old or odd counts as "not Premium". This only changes wording, it never unlocks anything.
  function who(store, now) {
    let user = null;
    for (let i = 0; i < store.length && !user; i++) {
      const key = store.key(i); if (!/^sb-.+-auth-token$/.test(key)) continue;
      try { user = JSON.parse(store.getItem(key)).user || null; } catch (e) { /* not a sign-in we can read */ }
    }
    if (!user || !user.id || user.is_anonymous) return { as: 'visitor' };
    try {
      const { value: v, savedAt } = JSON.parse(store.getItem('premium.entitlement.' + user.id));
      const end = Date.parse(v.expiresAt) + (v.autoRenew === true ? RENEWAL_GRACE : 0);
      if (v.active === true && end > now && now - savedAt <= WEEK && savedAt <= now + 6e4) return { as: 'premium', yearly: v.period === 'yearly', ends: v.autoRenew !== true, date: Date.parse(v.expiresAt) };
    } catch (e) { /* no answer remembered */ }
    return { as: 'member' };
  }

  // Dailies change at midnight in Kansas City (US Central). Today's cannot be replayed until tomorrow.
  const centralDay = (now) => { const p = {}; new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(now).forEach((x) => { p[x.type] = +x.value; }); return Date.UTC(p.year, p.month - 1, p.day); };
  const levels = (day, today) => (day >= today ? [] : ['Easy', 'Challenge', 'Expert'].filter((l) => day >= FIRST[l]));
  const fmt = (t, o) => new Date(t).toLocaleDateString('en-US', o);

  // A press that breaks is reported too, not only a page that does not start.
  const safe = (fn) => (e) => { try { fn(e); } catch (err) { if (window.pipdleReport) window.pipdleReport('premium-page', err); } };

  function start() {
    const $ = (i) => document.getElementById(i), $$ = (s) => [...document.querySelectorAll(s)];
    let store = null; try { store = window.localStorage; } catch (e) { /* blocked: a visitor */ }
    const me = store ? who(store, Date.now()) : { as: 'visitor' };
    document.body.dataset.as = me.as;
    $$('[data-for]').forEach((e) => { e.hidden = !e.dataset.for.split(' ').includes(me.as); });
    if (me.as === 'premium') $('plan').textContent = `${me.yearly ? 'Yearly' : 'Monthly'} plan, ${me.ends ? 'ends' : 'renews'} ${fmt(me.date, { month: 'long', day: 'numeric', year: 'numeric' })}.`;

    const pics = $$('#dice img');
    $$('#themes button').forEach((b) => { b.onclick = safe(() => {
      $('board').dataset.theme = b.dataset.theme; $('bname').textContent = `${b.textContent} theme`;
      pics.forEach((p) => { p.src = p.getAttribute('src').replace(/[aen](?=[WBRG]\d\.webp$)/, b.dataset.theme); });
      $$('#themes button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    }); });

    const today = centralDay(Date.now()), month = (t, add) => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + add, 1); };
    let shown, picked;
    const draw = () => {
      const d = new Date(shown), n = new Date(month(shown, 1) - DAY).getUTCDate();
      $('cname').textContent = fmt(shown, { month: 'long', year: 'numeric', timeZone: 'UTC' });
      $('days').innerHTML = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((x) => `<span>${x}</span>`).join('') + Array.from({ length: n }, (_, i) => { const t = shown + i * DAY; return `<button type="button" data-t="${t}"${i ? '' : ` style="grid-column:${d.getUTCDay() + 1}"`}${levels(t, today).length ? '' : ' disabled'} aria-label="${fmt(t, { month: 'long', day: 'numeric', timeZone: 'UTC' })}" aria-pressed="${t === picked}">${i + 1}</button>`; }).join('');
      $('cprev').disabled = shown <= month(FIRST.Challenge, 0); $('cnext').disabled = shown >= month(today, 0);
    };
    const pick = (t) => {
      picked = t; shown = month(t, 0); draw(); const l = levels(t, today), last = l.pop();
      $('csay').textContent = `${l.length ? l.join(', ') + ' or ' : ''}${last}: play ${fmt(t, { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })} again.`;
    };
    $('days').onclick = safe((e) => { const b = e.target.closest('button'); if (!b) return; pick(+b.dataset.t); document.querySelector(`#days [data-t="${picked}"]`).focus({ preventScroll: true }); });
    $('cprev').onclick = safe(() => { shown = month(shown, -1); draw(); }); $('cnext').onclick = safe(() => { shown = month(shown, 1); draw(); });
    pick(today - DAY);
  }
  return { who, centralDay, levels, start };
})();

if (typeof module === 'object') module.exports = PremiumPage;
else { try { PremiumPage.start(); } catch (e) { if (window.pipdleReport) window.pipdleReport('premium-page', e); } }
