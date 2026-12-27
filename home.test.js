// Guards for the one-page home page (2026-12-07 rebuild for the new rules: a random
// target every puzzle, Challenge needs 1 Power Die, Expert needs all 3).
'use strict';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const jsonld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);

// What a reader (or a crawler that does not run JavaScript) sees: the body text, no tags, no scripts.
const visible = html
  .replace(/<head>[\s\S]*?<\/head>/, '')
  .replace(/<script[\s\S]*?<\/script>/g, '')
  .replace(/<svg[\s\S]*?<\/svg>/g, '')
  .replace(/<[^>]+>/g, ' ');

// "6 × 5 − 3 ^ 2" → a JS expression. Only digits, spaces, parentheses and the five operators allowed.
function evaluate(expr) {
  const js = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\^/g, '**');
  assert.match(js, /^[\d\s()+\-*/]+$/, `unexpected characters in ${expr}`);
  return Function(`"use strict"; return (${js});`)();
}
const digits = (expr) => (expr.match(/\d/g) || []).map(Number).sort();

test('no visible text mentions 37: the target is random now', () => {
  assert.doesNotMatch(visible, /\b37\b/);
  assert.doesNotMatch(visible, /15:37|exactly 37/);
});

test('the game can be played on this website: every Play link goes to /game, and the page says so (David, 2026-12-23)', () => {
  // This replaced "phone apps only" (Bryce, 2026-12-07; Bryce agreed to the change, 2026-12-23).
  assert.doesNotMatch(html, /pipdle\.app/, 'never the old game address');
  const plays = [...html.matchAll(/<a [^>]*href="(\/game[^"]*)"/g)].map((m) => m[1]);
  assert.deepStrictEqual([...new Set(plays)].sort(), ['/game', '/game?daily=challenge', '/game?daily=easy', '/game?daily=expert']);
  // Every link that says Play goes to the game, not only the ones that already point there.
  for (const [, href, words] of html.matchAll(/<a [^>]*href="([^"]*)"[^>]*>([^<]*)<\/a>/g)) if (/^Play\b/.test(words)) assert.match(href, /^\/game(\?|$)/, words);
  assert.match(visible, /play in your web browser/);
  assert.match(visible, /Any modern web browser, iPhone and iPad \(App Store\)/);
  const game = jsonld['@graph'].find((n) => [].concat(n['@type']).includes('VideoGame'));
  assert.deepStrictEqual(game.gamePlatform, ['Web browser', 'iOS', 'Android']);
});

test('the company and both founders are named (David, 2026-12-23)', () => {
  assert.match(visible, /Founded by Bryce Casper and David Kearney\./);
  assert.match(visible, /HiiPointe Games LLC/);
});

test('what the page says about Dailies, streaks and ads is what the game does (blind review, 2026-12-23)', () => {
  assert.match(visible, /Come back before the time is up, open the same Daily and carry on\. Only giving up, or running out of time, ends it/);
  assert.doesNotMatch(visible, /leav\w+ the (gameplay )?screen forfeits|straight back into the puzzle|on the Stats page that/i);
  assert.match(visible, /day streak grows every day you solve at least one Daily/);
  assert.match(visible, /Press Give up to see how it could be done/);
  assert.match(visible, /There are no ads on this website today/);
  // …and that stays true: nothing on this site loads an ad.
  const pages = fs.readdirSync(ROOT, { recursive: true }).map(String).filter((f) => f.endsWith('.html') && !/node_modules/.test(f));
  assert.ok(pages.length > 15);
  for (const f of pages) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, f), 'utf8'), /googlesyndication|adsbygoogle/, f);
});

test('the order of operations is named every common way: PEMDAS, BODMAS, BIDMAS and GEMDAS', () => {
  for (const name of ['PEMDAS', 'BODMAS', 'BIDMAS', 'GEMDAS']) assert.match(visible, new RegExp(`\\b${name}\\b`), name);
});

test('the new rules are stated: random target, Challenge needs one Power Die, Expert all three', () => {
  assert.match(visible, /Every puzzle rolls a brand-new target/);
  assert.match(visible, /at least 1 of the 3 Power Dice used correctly/);
  assert.match(visible, /all 3 Power Dice used correctly/);
  assert.doesNotMatch(visible, /at least two|2 of 3|two of the three/i);
});

test('every demo roll is solved correctly and uses exactly its seven dice', () => {
  const rolls = JSON.parse(html.match(/id="demo-rolls">([\s\S]*?)<\/script>/)[1]);
  assert.ok(rolls.length >= 5);
  const targets = new Set();
  for (const r of rolls) {
    assert.strictEqual(r.dice.length, 7);
    assert.strictEqual(evaluate(r.solution), r.target, r.solution);
    assert.deepStrictEqual(digits(r.solution), [...r.dice].sort(), `${r.solution} must use exactly ${r.dice}`);
    targets.add(r.target);
  }
  assert.strictEqual(targets.size, rolls.length, 'every demo roll has a different target');
});

test('the first demo roll is already in the HTML (no JavaScript needed to see it)', () => {
  const rolls = JSON.parse(html.match(/id="demo-rolls">([\s\S]*?)<\/script>/)[1]);
  const demo = html.match(/<div class="demo" id="demo">([\s\S]*?)<script/)[1];
  assert.ok(demo.includes(`<b>${rolls[0].target}</b>`));
  const shown = [...demo.matchAll(/class="die[^"]*" role="img" aria-label="(\d)"/g)].map((m) => Number(m[1]));
  assert.deepStrictEqual(shown, rolls[0].dice);
});

test('every worked example adds up and uses its seven dice', () => {
  const blocks = [...html.matchAll(/<div class="solve">([\s\S]*?)<p class="why">/g)].map((m) => m[1]);
  assert.strictEqual(blocks.length, 3, 'one example per mode');
  for (const b of blocks) {
    const target = Number(b.match(/<b>(\d+)<\/b>/)[1]);
    const start = b.match(/<li><b>Start<\/b> ([^<]+)<\/li>/)[1].replace(/²/g, '^2');
    const dice = [...b.matchAll(/role="img" aria-label="(\d)"/g)].map((m) => Number(m[1]));
    assert.strictEqual(evaluate(start), target, start);
    assert.deepStrictEqual(digits(start), dice.sort(), `${start} must use exactly its dice`);
  }
});

test('everything is on one page: no carousel, no tabs, no collapsed FAQ answers', () => {
  assert.doesNotMatch(html, /role="tablist"|role="tabpanel"|class="slide"|<details/);
  const qs = html.match(/<div class="qa"><h4>/g) || [];
  assert.ok(qs.length >= 10 && qs.length <= 14, `FAQ has ${qs.length} questions: only what players really ask`);
  for (const id of ['how', 'modes', 'power', 'examples', 'daily', 'friends', 'reviews', 'faq', 'what', 'download']) {
    assert.match(html, new RegExp(`<section[^>]* id="${id}"`), id);
  }
});

test('no search bait, one glossary (its own page), and the rules are told once (2026-12-23)', () => {
  assert.doesNotMatch(visible, /dementia|engineers|seniors|homeschool|grade level|best math games|brain sharp/i);
  assert.ok(!/id="glossary"|"DefinedTerm|\/#glossary/.test(html));
  const links = [...html.matchAll(/<main[\s\S]*<\/main>/g)][0][0].match(/href="\/glossary\/"/g);
  assert.strictEqual(links.length, 1, 'one link to the glossary on the page itself');
  for (const id of ['faq', 'what']) assert.doesNotMatch(html.slice(html.indexOf(`id="${id}"`)).split('</section>')[0], /exactly once|used correctly|in an addition/, id);
  // Every word the old copy explained has its place in the glossary.
  const glossary = fs.readFileSync(path.join(ROOT, 'glossary/index.html'), 'utf8');
  for (const term of ['Target', 'Daily', 'Practice', 'Power Dice', 'Easy', 'Challenge', 'Expert', 'Perfect Solve', 'Puzzle Piece', 'Blitz Colosseum', 'Solo Blitz', 'Blitz Battle', 'Battle Friends', 'Podium', 'Streak']) assert.ok(glossary.includes(`<dt>${term}</dt>`), term);
  assert.match(glossary, /Valid Solve/);
});

test('leaving a Daily is described the same way everywhere: the clock runs on, you can come back, giving up ends it', () => {
  const said = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\s+/g, ' ');
  assert.match(said('daily-math-puzzle/index.html'), /If you leave partway, the clock keeps running, and you can come back and carry on until the time is up\. Giving up ends that Daily/);
  assert.match(said('llms.txt'), /leaves partway can come back and carry on until the time is up; giving up ends that Daily/);
  for (const f of fs.readdirSync(ROOT, { recursive: true }).map(String).filter((x) => /\.(html|txt)$/.test(x))) assert.doesNotMatch(said(f), /quit partway|if you (quit|leave)[^.]*\b(is over|forfeits?|ends)\b/i, f);
});

test('"HiiPointe Games presents" sits right above the big Pipdle name, outside the h1', () => {
  assert.match(html, /<p class="presents"><a href="https:\/\/www\.hiipointegames\.com">HiiPointe Games<\/a> presents<\/p>\s*<p class="nm">Pipdle<\/p>/);
});

test('section order: how, modes (with the "Easy mode examples" box), Power Dice, worked solves ... then "What is Pipdle?" and the final Play panel (Bryce, 2026-12-07; David, 2026-12-23)', () => {
  const order = [...html.matchAll(/<section[^>]* id="([a-z-]+)"/g)].map((m) => m[1]);
  assert.deepStrictEqual(order.slice(0, 4), ['how', 'modes', 'power', 'examples']);
  const modes = html.slice(html.indexOf('id="modes"'), html.indexOf('id="power"'));
  // inside Game modes: the three mode cards, then the try box, then Daily/Practice and Blitz
  const iCards = modes.indexOf('class="card expert"'), iTry = modes.indexOf('<h3 class="try-title"><span class="m-easy">Easy</span> mode examples</h3>'), iDaily = modes.indexOf('Daily puzzles and Practice');
  assert.ok(iCards > 0 && iCards < iTry && iTry < iDaily, 'mode cards, then Easy mode examples, then Daily/Practice');
  assert.deepStrictEqual(order.slice(-3), ['premium', 'what', 'download'], 'premium, the facts, then the final Play panel');
  assert.ok(html.indexOf('id="demo"') > html.indexOf('id="modes"') && html.indexOf('id="demo"') < html.indexOf('id="power"'), 'the demo box is in Game modes');
});

test('mode names are colour-coded in the mode cards and the worked solves', () => {
  for (const [mode, cls] of [['Easy', 'm-easy'], ['Challenge', 'm-challenge'], ['Expert', 'm-expert']]) {
    assert.match(html, new RegExp(`<h3 class="${cls}">${mode}</h3>`), `${mode} card`);
    assert.match(html, new RegExp(`<h3 class="mode-title ${cls}">${mode}<span class="sr-only">`), `${mode} worked solve`);
  }
  const css = fs.readFileSync(path.join(ROOT, 'css/home.css'), 'utf8');
  // David, 2026-12-23: Expert is gold everywhere, as in the app, so the main button has a color of its own.
  for (const rule of ['.day.expert{--c:', '.card.expert{--c:', '.m-expert{color:']) assert.ok(css.includes(rule + 'var(--gold)'), rule);
  assert.match(fs.readFileSync(path.join(ROOT, 'daily-math-puzzle/index.html'), 'utf8'), /<li class="gold-c"><b>3<\/b><div><h3>Expert<\/h3>/);
});

test('the main button is one color on every page, easy to read, and no level wears it', () => {
  const light = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const [home, guide, play] = ['css/home.css', 'css/guide.css', 'play/index.html'].map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8'));
  const of = (css, n) => css.match(new RegExp(`--${n}:(#[0-9a-f]{6})`, 'i'))[1];
  for (const css of [home, guide]) {
    assert.match(css, /\.big\{[^}]*background:var\(--btn\);color:var\(--dk\)/);
    for (const n of ['gold', 'cy', 'gr']) assert.notStrictEqual(of(css, 'btn'), of(css, n), n);
    assert.ok(contrast(of(css, 'btn'), of(css, 'dk')) >= 7);
  }
  assert.strictEqual(of(home, 'btn'), of(guide, 'btn'));
  assert.strictEqual(of(play, 'magenta'), of(home, 'btn'));
  assert.match(play, /\.btn-primary\{\s*color:#0a0620;\s*background:var\(--magenta\)/);
  assert.ok(contrast(of(play, 'muted'), of(play, 'bg')) >= 4.5);
});

test('every section heading is unique and the page has exactly one h1', () => {
  assert.strictEqual((html.match(/<h1[ >]/g) || []).length, 1);
  const h2 = [...html.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((m) => m[1]);
  assert.strictEqual(new Set(h2).size, h2.length);
});

test('structured data: a free mobile game with the real rating shown on the page', () => {
  const game = jsonld['@graph'].find((n) => [].concat(n['@type']).includes('VideoGame'));
  assert.deepStrictEqual(game['@type'], ['VideoGame', 'MobileApplication', 'WebApplication']);
  assert.strictEqual(game.offers.price, '0');
  // Only claim a rating the page itself shows.
  assert.match(visible, new RegExp(`${game.aggregateRating.ratingValue}\\s+from ${game.aggregateRating.ratingCount} ratings`));
  assert.ok(!JSON.stringify(game.description).includes('37'));
  assert.ok(!JSON.stringify(game.featureList).includes('37'));
});

test('fonts, stylesheet and script are self-hosted and exist', () => {
  for (const f of ['fonts/unbounded.woff2', 'fonts/inter.woff2', 'fonts/OFL-LICENSE.txt', 'css/home.css', 'js/home.js', 'js/report.js', 'js/practice.js', 'js/practice-rules.js']) {
    assert.ok(fs.existsSync(path.join(ROOT, f)), f);
  }
  assert.doesNotMatch(html, /fonts\.googleapis\.com/);
});

test('the practice board moves only with transform and opacity, and not for people who ask for less motion', () => {
  const css = fs.readFileSync(path.join(ROOT, 'css/home.css'), 'utf8').replace(/\r/g, '');
  const from = css.indexOf('@media(prefers-reduced-motion:no-preference){.rolled'), part = css.slice(from, css.indexOf('/* the galaxy: the old swirl', from));
  for (const name of ['drop', 'off', 'hop', 'burst']) assert.ok(part.includes('@keyframes ' + name + '{'), name);
  const frames = [...part.matchAll(/@keyframes \w+\{((?:[^{}]+\{[^{}]*\})+)\}/g)].map((m) => m[1]).join('');
  assert.deepStrictEqual([...new Set([...frames.matchAll(/[{;]([a-z-]+):/g)].map((m) => m[1]))].sort(), ['opacity', 'transform']);
  assert.ok(!part.includes('infinite'));
  assert.ok(!/\.eq7 i\{[^}]*background:/.test(css), 'the short form of background erases the dice in the equation');
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.cue-label,\.scroll-cue i\{animation:none!important\}/, 'the Scroll sign stands still too');
});

test('the big pictures are sharp on a 2x screen: ring, the die in the middle of the galaxy, Premium dice', () => {
  const width = (f) => { const b = fs.readFileSync(path.join(ROOT, 'img', f)); assert.strictEqual(b.toString('latin1', 12, 16), 'VP8X', f); return b.readUIntLE(24, 3) + 1; };
  assert.ok(width('ring.webp') >= 500); assert.ok(width('h-white.webp') >= 640);
  for (const f of fs.readdirSync(path.join(ROOT, 'img/premium')).filter((n) => /^[aen][WBRG]\d/.test(n))) assert.ok(width('premium/' + f) >= 184, f);
  assert.match(fs.readFileSync(path.join(ROOT, 'js/home.js'), 'utf8'), /b\.width < 820 \? 3 : 2/, 'the galaxy is drawn at a phone\'s real sharpness');
});

test('on a phone the words never lie on top of the dice galaxy while it is at rest (David, 2026-12-27)', () => {
  const css = fs.readFileSync(path.join(ROOT, 'css/home.css'), 'utf8'), at = css.indexOf('@media(max-width:820px){.sky'), phone = css.slice(at, css.indexOf('@media(prefers-reduced-motion:reduce){.gal{height:auto}', at));
  const pips = phone.match(/\.gal #pips\{([^}]*)\}/)[1], say = phone.match(/\.gal \.say\{([^}]*)\}/)[1], pin = phone.match(/\.gal \.pin\{([^}]*)\}/)[1];
  // The picture takes its own room on the page (it was laid under a 619 px block of text) and waits under the menu.
  assert.match(pips, /position:sticky/); assert.match(pips, /top:104px/); assert.match(pips, /height:min\(100svh - 104px,125vw\)/);
  assert.match(pin, /height:auto/); assert.match(pin, /overflow:visible/, 'anything else would switch sticky off');
  assert.match(say, /margin:18vh 0 0/, 'some scrolling before the words slide over it');
  assert.match(css, /max-width:820px\) and \(prefers-reduced-motion:reduce\)\{\.gal #pips\{position:relative;top:0\}\.gal \.say\{margin-top:0\}\}/);
  assert.match(fs.readFileSync(path.join(ROOT, 'js/home.js'), 'utf8'), /cy = ph \? h \* \.5 : .*Math\.min\(w \* \.42, h \* \.5\)/, 'in the middle of its room, and no wider than the screen');
});

test('the scroll cue links to the dice galaxy, and there is no Pause button (Bryce, 2026-12-07)', () => {
  assert.match(html, /<a class="scroll-cue" href="#galaxy"><span class="cue-label">Scroll<\/span><i aria-hidden="true"><\/i><\/a>/);
  assert.doesNotMatch(html, /motion-btn|Pause animation/);
});

test('the moving background respects reduced motion and stops when off screen', () => {
  const js = fs.readFileSync(path.join(ROOT, 'js/home.js'), 'utf8');
  assert.match(js, /prefers-reduced-motion: reduce/);
  assert.match(js, /visibilitychange/);
  assert.match(js, /IntersectionObserver/);
});

test('a gold box marks each Power Die used correctly, and a key explains it (Bryce, 2026-12-07)', () => {
  assert.match(html, /<p class="key"><span class="ok-box" aria-hidden="true">\d<\/span> A gold box marks a Power Die used correctly\.<\/p>/);
  assert.ok(html.indexOf('class="key"') < html.indexOf('<div class="solve">'), 'the key sits above the examples');
  const blocks = [...html.matchAll(/<div class="solve">([\s\S]*?)<p class="why">/g)].map((m) => m[1]);
  // Easy has no Power Dice; the Challenge example uses one correctly; Expert uses all three.
  blocks.forEach((b, i) => {
    const want = [0, 1, 3][i];
    const eq = b.match(/<p class="eqline">([\s\S]*?)<\/p>/)[1];
    assert.strictEqual((eq.match(/class="[gbr] ok"/g) || []).length, want, `boxed numbers in example ${i + 1}`);
    assert.strictEqual((b.match(/class="die (green|blue|red) ok"/g) || []).length, want, `boxed dice in example ${i + 1}`);
  });
  const css = fs.readFileSync(path.join(ROOT, 'css/home.css'), 'utf8');
  assert.match(css, /\.die\.ok\{outline:3px solid var\(--gold\)/);
  assert.match(css, /\.eqline \.ok,\.ok-box\{[^}]*border:2px solid var\(--gold\)/);
});

test('every picture, script and section link on the home page exists', () => {
  const css = fs.readFileSync(path.join(ROOT, 'css/home.css'), 'utf8');
  const files = [...html.matchAll(/(?:src|href)="(\/(?:img|js|css|fonts)\/[^"]+)"/g), ...css.matchAll(/url\((\/[^)]+)\)/g)].map((m) => m[1]);
  assert.ok(files.length > 40);
  for (const f of files) assert.ok(fs.existsSync(path.join(ROOT, f)), f);
  const ids = new Set([...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(id), '#' + id);
});

test('nothing can be scrolled sideways: the floating dice reach past the edge', () => {
  // On body alone the browser hands the rule to the window, where it is weaker: the page was 50px too wide.
  for (const f of ['css/home.css', 'css/guide.css']) {
    const css = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert.match(css, /(^|\})html\{[^}]*overflow-x:clip/m, f);
    assert.match(css, /(^|\})body\{[^}]*overflow-x:clip/m, f);
  }
});

test('the sky stays sharp: soft clouds from a small picture, stars as shapes, and it never grows heavy', () => {
  const size = (f) => fs.statSync(path.join(ROOT, 'img', f)).size;
  for (const f of ['css/home.css', 'css/guide.css']) {
    const css = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert.match(css, /\/img\/stars\.svg/); assert.match(css, /\/img\/clouds-wide\.webp/); assert.doesNotMatch(css, /\/img\/sky-/);
  }
  assert.ok(size('stars.svg') + size('clouds-wide.webp') < 40000 && size('stars.svg') + size('clouds-tall.webp') < 40000);
});
