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

const NAV = [['/', 'Home'], ['/game', 'Play'], ['/guides/', 'Guides'], ['/glossary/', 'Glossary'], ['/privacy', 'Privacy'], ['/terms', 'Terms'], ['mailto:contactus@hiipointegames.com', 'Contact']];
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
<nav class="chips" aria-label="In this ${label}"><ul>
${chips.map(([id, t]) => `  <li><a href="#${id}">${t}</a></li>`).join('\n')}
</ul></nav><div class="prog" aria-hidden="true"></div></header>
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
  const step = `<figure class="panel step" aria-label="${g.stepLabel || 'An equation solved one step at a time'}"><p class="now" id="sname">${s0.name}</p><div class="eq" id="seq">${line(s0.eq, true, s0.hot)}</div><p class="say" id="ssay" aria-live="polite">${s0.say}</p><div class="row js"><button type="button" class="big" id="snext">Next step</button><button type="button" class="btn" id="sback" disabled>Back</button></div></figure>`;
  const parts = {
    toy: t0 && `<figure class="panel toy"><div class="ringed"><img src="/img/ring.webp" alt="" width="190" height="190" loading="lazy"><div>Total<b id="ptot">${t0.total}</b></div></div><div><div class="eq" id="peq">${line(t0.eq, true)}</div><p class="say" id="psay" aria-live="polite">${t0.say}</p><div class="picks js" role="group" aria-label="Choose an equation" id="ppick"></div></div></figure>`,
    quiz: q0 && `<figure class="panel quiz js"><p class="now" id="qn">Question 1 of ${G.quiz.length}</p><div class="eq big-eq" id="qq">${line(q0.eq, true)}${q0.right ? '' : '<span>= ?</span>'}</div><p class="ask" id="qask"${q0.ask ? '' : ' hidden'}>${q0.ask || ''}</p><div class="answers" id="qa"></div><p class="say" id="qs" aria-live="polite"></p><button type="button" class="big" id="qnext" hidden>Next question</button></figure>`,
    cta: '<div class="cta"><h3>Try it on real dice</h3><p>The practice puzzle is open to everyone. No account needed.</p><div class="row"><a class="big" href="/#board">Play a practice puzzle</a><a class="btn" href="/game">Today’s puzzles</a></div></div>',
  };
  const body = g.body.replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!parts[k]) throw new Error(`${slug}: nothing for {{${k}}}`); return parts[k]; }).trim();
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

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const s of slugs) fs.writeFileSync(path.join(ROOT, s, 'index.html'), build(s));
  console.log('built', slugs.length, 'guides');
}
