// Builds every guide page from tools/guides/<address>.html. Run after changing a guide: node tools/build-guides.mjs
// The built pages are committed (the site itself has no build step); guide.test.js fails if one is out of date.
//
// A guide file is a JSON block between <!-- and -->, then the sections as plain HTML. Its sums live in
// <address>/data.js. In the HTML, {{toy}}, {{quiz}} and {{cta}} drop in the shared parts; the step-by-step sum
// is always beside the title. Head, bar, authors, "More guides" and footer come from here, so they are the same everywhere.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), SITE = 'https://www.pipdle.com';
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
export const load = (slug) => { const [, json, body] = read(`tools/guides/${slug}.html`).match(/^<!--\n([\s\S]*?)\n-->\n([\s\S]*)$/); return { slug, body, ...JSON.parse(json) }; };
export const slugs = fs.readdirSync(path.join(ROOT, 'tools/guides')).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5));
const longDate = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

// These three draw a sum exactly as js/guide.js does; guide.test.js compares them.
const show = (t) => ({ '*': '×', '/': '÷', '-': '−' }[t] || t), COLOR = { g: 'green', b: 'blue', r: 'red' };
const die = (t) => `<i class="die${COLOR[t[1]] ? ' ' + COLOR[t[1]] : ''}" role="img" aria-label="${COLOR[t[1]] ? COLOR[t[1]] + ' ' : ''}${t[0]}" data-n="${t[0]}"></i>`;
export const line = (eq, asDie, hot = []) => eq.match(/\d+[gbr]?|./g).map((t, i) => (hot.some((r) => r[0] === i) ? '<span class="hot">' : '')
  + (/\d/.test(t) ? (/[gbr]/.test(t) || (asDie && /^[1-6]$/.test(t)) ? die(t) : `<b class="num">${t}</b>`) : `<span>${show(t)}</span>`) + (hot.some((r) => r[1] === i) ? '</span>' : '')).join('');

const NAV = [['/', 'Home'], ['/game', 'Play'], ['/guides/', 'Guides'], ['/glossary/', 'Glossary'], ['/premium/', 'Premium'], ['/privacy', 'Privacy'], ['/terms', 'Terms'], ['mailto:contactus@hiipointegames.com', 'Contact']];
export const head = ({ title, description, url, type = 'article', scripts = '', ld }) => `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<link rel="preload" href="/fonts/unbounded.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/guide.css">
${scripts}<meta name="description" content="${description}">
<link rel="canonical" href="${url}">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<meta name="google-adsense-account" content="ca-pub-6906001828646372">
<meta name="theme-color" content="#0a0620">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="Pipdle">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/og-card.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${SITE}/og-card.jpg">
<script type="application/ld+json">
${JSON.stringify({ '@context': 'https://schema.org', '@graph': [...ld,
  { '@type': 'Organization', '@id': SITE + '/#org', name: 'HiiPointe Games LLC', url: 'https://www.hiipointegames.com' },
  { '@type': 'WebSite', '@id': SITE + '/#site', name: 'Pipdle', url: SITE + '/', publisher: { '@id': SITE + '/#org' } }] }, null, 1)}
</script>
</head>
`;
export const crumbs = (url, trail) => ({ '@type': 'BreadcrumbList', '@id': url + '#crumb', itemListElement: trail.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
export const bar = (chips, label) => `<a class="skip" href="#main">Skip to the ${label}</a>
<header class="bar"><div class="top"><a href="/"><img src="/img/logo.svg" alt="Pipdle home" width="112" height="46"></a><a class="big" href="/game">Play today</a></div>
${chips.length ? `<nav class="chips" aria-label="In this ${label}"><ul>
${chips.map(([id, t]) => `  <li><a href="#${id}">${t}</a></li>`).join('\n')}
</ul></nav><div class="prog" aria-hidden="true"></div>` : ''}</header>
`;
export const footer = `<footer><nav aria-label="Site">${NAV.map(([u, t]) => `<a href="${u}">${t}</a>`).join('')}</nav><p>HiiPointe Games LLC, Kansas City. Founded by Bryce Casper and David Kearney.</p></footer>
</body>
</html>
`;
export const cards = (list) => `<div class="cards">${list.map((g) => `<a href="/${g.slug}/" class="${g.color}"><img src="/img/${g.picture}.webp" alt="" width="150" height="150" loading="lazy"><h3>${g.card}</h3><p>${g.cardText}</p></a>`).join('\n')}</div>`;
const person = (name, id) => ({ '@type': 'Person', '@id': `${SITE}/#${id}`, name, jobTitle: 'Co-founder', worksFor: { '@id': SITE + '/#org' } });

export function build(slug) {
  const g = load(slug), url = `${SITE}/${slug}/`, dataFile = `${slug}/data.js`;
  const G = new Function(read(dataFile) + ';return GUIDE')(), s0 = G.steps[0], t0 = G.toy?.[0], q0 = G.quiz?.[0];
  const step = `<figure class="panel step" aria-label="${g.stepLabel || 'An equation solved one step at a time'}"><p class="now" id="sname">${s0.name}</p><div class="eq" id="seq">${line(s0.eq, !G.plain, s0.hot)}</div><p class="say" id="ssay" aria-live="polite">${s0.say}</p><div class="row js"><button type="button" class="big" id="snext">Next step</button><button type="button" class="btn" id="sback" disabled>Back</button></div></figure>`;
  const parts = {
    toy: t0 && `<figure class="panel toy"><div class="ringed"><img src="/img/ring.webp" alt="" width="190" height="190" loading="lazy"><div>Total<b id="ptot">${t0.total}</b></div></div><div><div class="eq" id="peq">${line(t0.eq, !G.plain)}</div><p class="say" id="psay" aria-live="polite">${t0.say}</p><div class="picks js" role="group" aria-label="Choose an equation" id="ppick"></div></div></figure>`,
    quiz: q0 && `<figure class="panel quiz js"><p class="now" id="qn">Question 1 of ${G.quiz.length}</p><div class="eq big-eq" id="qq">${line(q0.eq, !G.plain)}${q0.right ? '' : '<span>= ?</span>'}</div><p class="ask" id="qask"${q0.ask ? '' : ' hidden'}>${q0.ask || ''}</p><div class="answers" id="qa"></div><p class="say" id="qs" aria-live="polite"></p><button type="button" class="big" id="qnext" aria-describedby="qs" hidden>Next question</button></figure>`,
    cta: '<div class="cta"><h3>Try it on real dice</h3><p>The practice puzzle is open to everyone. No account needed.</p><div class="row"><a class="big" href="/#board">Play a practice puzzle</a><a class="btn" href="/game">Today’s puzzles</a></div></div>',
  };
  const body = g.body.replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!parts[k]) throw new Error(`${slug}: nothing for {{${k}}}`); return parts[k]; }).replace(/<div class="table">/g, '<div class="table" tabindex="0">').replace(/ = (?=[\d−])/g, ' =\u00a0').replace(/(\d) \^ (?=\d)/g, '$1\u00a0^\u00a0').trim();
  const minutes = Math.max(3, Math.round(g.body.replace(/<[^>]+>/g, ' ').split(/\s+/).length / 210));
  const ld = [{ '@type': 'Article', '@id': url + '#article', headline: g.h1, description: g.description, image: SITE + '/og-card.jpg', inLanguage: 'en-US', datePublished: g.published, dateModified: g.updated, isAccessibleForFree: true,
    author: [person('Bryce Casper', 'bryce-casper'), person('David Kearney', 'david-kearney')], publisher: { '@id': SITE + '/#org' }, mainEntityOfPage: url, isPartOf: { '@id': SITE + '/#site' } },
  crumbs(url, [['Home', SITE + '/'], ['Guides', SITE + '/guides/'], [g.card, url]])];
  return head({ title: g.title, description: g.description, url, ld, scripts: ['/js/report.js', `/${dataFile}`, '/js/guide.js'].map((s) => `<script src="${s}" defer></script>\n`).join('') })
    .replace('</head>', '<meta name="author" content="Bryce Casper and David Kearney">\n<noscript><style>.js{display:none!important}</style></noscript>\n</head>')
    + `<body>
${bar(g.chips, 'guide')}<main id="main"><article>
<div class="hero"><div class="in"><div><p class="crumb"><a href="/guides/">Guides</a></p><h1>${g.h1}</h1>
<p class="lede">${g.lede}</p>
<p class="by">By <a href="#authors">Bryce Casper and David Kearney</a>, founders of HiiPointe Games<br>Updated <time datetime="${g.updated}">${longDate(g.updated)}</time>. ${minutes} minute read.</p></div>
${step}</div></div>

${body}

<section id="authors" class="authors panel"><div class="pair" aria-hidden="true"><img src="/img/h-blue.webp" alt="" width="96" height="96" loading="lazy"><img src="/img/h-white2.webp" alt="" width="96" height="96" loading="lazy"></div><div><h2>About the authors</h2><p>Bryce Casper and David Kearney founded HiiPointe Games in Kansas City and make Pipdle, the daily dice math puzzle. Found a mistake in this guide? Write to <a href="mailto:contactus@hiipointegames.com">contactus@hiipointegames.com</a> and we will fix it.</p></div></section>
</article>
<section id="more" class="more"><div><h2>More guides</h2>${cards(g.more.map(load))}</div></section></main>
${footer}`;
}

// The list of guides (/guides/) and the glossary (/glossary/) use the same head, bar and footer.
const GROUPS = [['play', 'Play better', 'How the puzzle works, and how to get quicker at it.', ['how-to-solve-pipdle', 'power-dice', 'powers-worth-knowing']],
  ['math', 'The math behind it', 'The rules of arithmetic, explained without the school voice.', ['order-of-operations', 'mental-math-practice', 'teaching-order-of-operations']],
  ['daily', 'Daily puzzles', 'Where the idea came from, and why one a day is enough.', ['wordle-for-math', 'daily-math-puzzle']]];
export const TERMS = [['puzzle', 'The puzzle', [
  ['target', 'Target', 'The number your equation has to equal. Every puzzle gets a new one.'],
  ['roll', 'Roll', 'The seven dice you are given. You use every one of them exactly once.'],
  ['solve', 'Solve', 'An equation that uses all seven dice and equals the target. In Challenge and Expert it must follow the Power Dice rule of the mode as well. The game also calls it a Valid Solve. Most puzzles have many.'],
  ['order', 'Order of operations', 'The order in which an equation is worked out: parentheses, exponents, then times and divide, then plus and minus. Our guide explains it <a href="/order-of-operations/">step by step</a>.'],
  ['caret', 'Caret (^)', 'The sign for an exponent. 2 ^ 5 means 2 × 2 × 2 × 2 × 2, which is 32.'],
  ['hint', 'Hint', 'A nudge toward a solve when you are stuck.']]],
 ['dice', 'Power Dice', [
  ['power-dice', 'Power Dice', 'The three colored dice in Challenge and Expert. Each has its own rule. There is a <a href="/power-dice/">full guide with examples</a>.'],
  ['green-die', 'Green die', 'Has to be in an addition or a subtraction.'],
  ['blue-die', 'Blue die', 'Has to be in a multiplication or a division.'],
  ['red-die', 'Red die', 'Has to be part of an exponent. In Challenge it can be the base or the power. In Expert it has to be the power.'],
  ['perfect-solve', 'Perfect Solve', 'A solve in which all three Power Dice follow their rules. Expert requires it. In Challenge it is a bonus.']]],
 ['modes', 'Modes', [
  ['easy', 'Easy', 'Seven white dice and no extra rules.'],
  ['challenge', 'Challenge', 'Four white dice and three Power Dice. At least one Power Die has to follow its rule.'],
  ['expert', 'Expert', 'The same dice as Challenge, but all three Power Dice have to follow their rules.'],
  ['daily', 'Daily', 'The timed puzzle of the day, the same for every player. There is one for each mode, and new ones arrive at midnight US Central time.'],
  ['practice', 'Practice', 'Puzzles without a clock, as many as you like. They do not count toward the leaderboards.']]],
 ['blitz', 'Blitz and friends', [
  ['blitz-colosseum', 'Blitz Colosseum', 'The speed area of the game. It holds Solo Blitz and Blitz Battle.'],
  ['solo-blitz', 'Solo Blitz', 'Speed rounds from one to ten minutes, raced against your own best.'],
  ['blitz-battle', 'Blitz Battle', 'A one against one speed race with a friend. Both players get the same dice and the same target.'],
  ['battle-friends', 'Battle Friends', 'Head-to-head play against a friend you have added in the game.']]],
 ['score', 'Keeping score', [
  ['podium', 'Podium', 'The three fastest solves of the day for one Daily.'],
  ['leaderboard', 'Global Leaderboard', 'The longer ranking on the Leaderboards page, separate from the podium of the day.'],
  ['streak', 'Streak', 'How many days in a row you have solved at least one Daily. Each mode also keeps its own.'],
  ['puzzle-piece', 'Puzzle Piece', 'A reward you collect from the Dailies: one for a Perfect Solve on the Challenge Daily, two for a very fast Expert Daily.']]]];

export function buildIndex() {
  const url = SITE + '/guides/', title = 'Pipdle Guides: Solve Better, Understand the Math', description = 'Eight short guides by the makers of Pipdle: how to solve any puzzle, Power Dice, the order of operations, powers, mental math and daily puzzles.';
  const ld = [{ '@type': 'CollectionPage', '@id': url + '#page', name: title, description, url, inLanguage: 'en-US', hasPart: GROUPS.flatMap((g) => g[3]).map((s) => ({ '@id': `${SITE}/${s}/#article` })), isPartOf: { '@id': SITE + '/#site' } }, crumbs(url, [['Home', SITE + '/'], ['Guides', url]])];
  return head({ title, description, url, type: 'website', ld }) + `<body class="index">
${bar(GROUPS.map(([id, t]) => [id, t]), 'page')}<main id="main"><div class="hero"><div class="in"><h1>Guides</h1><p class="lede">Short, honest guides by the two people who make Pipdle. Most have something to try along the way, and none of them needs an account.</p></div></div>
${GROUPS.map(([id, t, say, list]) => `<section class="all" id="${id}"><h2>${t}</h2><p>${say}</p>${cards(list.map(load))}</section>`).join('\n')}
<section class="all"><p>Looking for the meaning of a word? Every Pipdle term is in the <a href="/glossary/">glossary</a>.</p></section></main>
${footer}`;
}
export function buildGlossary() {
  const url = SITE + '/glossary/', title = 'Pipdle Glossary: Every Term Explained', description = 'What every word in Pipdle means, from target and Power Dice to Perfect Solve, Puzzle Piece, Blitz Colosseum and podium.', plain = (s) => s.replace(/<[^>]+>/g, '');
  const ld = [{ '@type': 'DefinedTermSet', '@id': url + '#terms', name: 'Pipdle glossary', url, inLanguage: 'en-US', hasDefinedTerm: TERMS.flatMap((g) => g[2]).map(([id, name, d]) => ({ '@type': 'DefinedTerm', '@id': `${url}#${id}`, name, description: plain(d) })) }, crumbs(url, [['Home', SITE + '/'], ['Glossary', url]])];
  return head({ title, description, url, type: 'website', ld }) + `<body class="index">
${bar(TERMS.map(([id, t]) => ['g-' + id, t]), 'page')}<main id="main"><article><div class="hero"><div class="in"><h1>Glossary</h1><p class="lede">Every word you will meet in Pipdle, in plain English.</p></div></div>
${TERMS.map(([id, t, list]) => `<section id="g-${id}"><h2>${t}</h2><dl class="terms">${list.map(([i, name, d]) => `<div id="${i}"><dt>${name}</dt><dd>${d}</dd></div>`).join('')}</dl></section>`).join('\n')}
<section><div class="cta"><h3>See it in action</h3><p>The practice puzzle is open to everyone. No account needed.</p><div class="row"><a class="big" href="/#board">Play a practice puzzle</a><a class="btn" href="/guides/">All guides</a></div></div></section></article></main>
${footer}`;
}

export function buildPremium() {
  const url = SITE + '/premium/', title = 'Pipdle Premium: Past Dailies, Deep Stats and Themes', description = 'What Pipdle Premium adds to the free daily dice puzzle: past Dailies, Deep Stats, full history, themes, and no ads in the phone apps. $3.99 a month or $24.99 a year in the US.';
  const ld = [{ '@type': 'WebPage', '@id': url + '#page', name: title, description, url, inLanguage: 'en-US', isPartOf: { '@id': SITE + '/#site' } }, crumbs(url, [['Home', SITE + '/'], ['Pipdle Premium', url]])];
  return head({ title, description, url, type: 'website', ld, scripts: '<link rel="stylesheet" href="/css/premium.css">\n<script src="/js/report.js" defer></script>\n<script src="/js/premium.js" defer></script>\n' })
    .replace('</head>', '<noscript><style>.js{display:none!important}</style></noscript>\n</head>')
    + `<body data-as="visitor">\n${bar([], 'page')}<main id="main">\n${read('tools/premium.html').replace(/^<!--[\s\S]*?-->\n/, '')}</main>\n${footer}`;
}

export const build404 = () => head({ title: 'Page not found | Pipdle', description: 'This page does not exist.', url: SITE + '/', type: 'website', ld: [] })
  .replace('index,follow,max-image-preview:large,max-snippet:-1', 'noindex').replace(/<link rel="canonical"[^>]*>\n/, '').replace(/<meta property="og:url"[^>]*>\n/, '').replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n/, '').replace('</head>', '<link rel="stylesheet" href="/css/legal.css">\n</head>')
  + `<body>\n${bar([], 'page')}<main id="main"><div class="doc lost"><img src="/img/h-white.webp" alt="" width="140" height="140"><h1>This roll missed</h1><p>There’s no page at this address. It may have moved, or the link has a typo.</p><div class="row"><a class="big" href="/#board">Play a practice puzzle</a><a class="btn" href="/">Go to the home page</a><a class="btn" href="/guides/">Read the guides</a></div></div></main>\n${footer}`;

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const s of slugs) fs.writeFileSync(path.join(ROOT, s, 'index.html'), build(s));
  fs.writeFileSync(path.join(ROOT, 'guides/index.html'), buildIndex()); fs.writeFileSync(path.join(ROOT, 'glossary/index.html'), buildGlossary()); fs.writeFileSync(path.join(ROOT, 'premium/index.html'), buildPremium()); fs.writeFileSync(path.join(ROOT, '404.html'), build404());
  console.log('built', slugs.length, 'guides, the list of guides, the glossary and the Premium page');
}
