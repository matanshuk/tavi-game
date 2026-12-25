// B-1105: the public pages Paddle's site review looks at. After a build, about/terms/refunds/privacy.html exist next to
// index.html, link to each other, terms names the seller, and the game links to them (menu, loading screen, Premium, Settings).
// Usage: node tests/checks/check-legal.js
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8');
const errs = [], PAGES = ['about', 'terms', 'refunds', 'privacy'];
const text = {};
for (const p of PAGES) {
  const f = p + '.html';
  if (!fs.existsSync(path.join(ROOT, f))) { errs.push(f + ' is missing (run build/build.py)'); continue; }
  text[p] = read(f);
  for (const q of PAGES) if (q !== p && !text[p].includes('href="' + q + '.html"')) errs.push(f + ' does not link to ' + q + '.html');
  if (!text[p].includes('href="./"')) errs.push(f + ' has no link back to the game');
  if (/href="(?!http)[^"]*\.md"/.test(text[p])) errs.push(f + ' still links to a .md file');
}
if (text.terms && !text.terms.includes('Matan Shuker')) errs.push('terms.html does not contain "Matan Shuker"');
if (text.terms && /\[(date|game address)\]|tavigame \(/.test(text.terms)) errs.push('terms.html still has a placeholder');
for (const p of ['about', 'terms']) if (text[p] && !text[p].includes('https://tavichords.com/')) errs.push(p + '.html does not give the game address (B-1152)');
for (const p of PAGES) if (text[p] && /github\.io/.test(text[p])) errs.push(p + '.html still has the old github.io address');
if (text.refunds && !text.refunds.includes('14-day money-back guarantee')) errs.push('refunds.html lacks the refund sentence');
if (text.about && !/\$4\.99/.test(text.about) || text.about && !/\$19\.99/.test(text.about)) errs.push('about.html lacks the two Premium prices');
// B-1159: the free week that turns into a paid month must be spelled out on the three pages
for (const p of ['about', 'terms', 'refunds']) if (text[p] && !(/7 (free )?days/.test(text[p]) && /cancel/i.test(text[p]))) errs.push(p + '.html does not explain the free week and how to cancel it');
if (text.about && /no card needed/i.test(text.about)) errs.push('about.html still promises a free week without a card');
// the game: page.html (loading screen and main menu) and 90-menus.js (Premium screen, Settings)
const page = read('src', 'page.html'), menus = read('src', 'js', '90-menus.js');
const boot = (/<div id="boot"[\s\S]*?<div id="stage">/.exec(page) || [''])[0], menu = (/id="menuLegal"[^]*?<\/p>/.exec(page) || [''])[0];
for (const p of PAGES) if (!boot.includes(p + '.html')) errs.push('loading screen does not link to ' + p + '.html');
for (const p of ['about', 'terms', 'privacy']) if (!menu.includes(p + '.html')) errs.push('main menu does not link to ' + p + '.html');
for (const [n, re] of [['TERMS_URL', /TERMS_URL='terms\.html'/], ['REFUNDS_URL', /REFUNDS_URL='refunds\.html'/], ['PRIVACY_URL', /PRIVACY_URL='privacy\.html'/], ['ABOUT_URL', /ABOUT_URL='about\.html'/]])
  if (!re.test(menus)) errs.push(n + ' in 90-menus.js does not point to the built page');
if (!/legalLinks\(\)/.test(menus)) errs.push('Settings does not show legalLinks()');
if (/github\.com\/matanshuk\/tavi-game\/blob\/main\/docs\/(privacy|legal)/.test(page + menus)) errs.push('the game still links to a GitHub legal doc');
if (errs.length) { console.log('check-legal FAILED:\n - ' + errs.join('\n - ')); process.exit(1); }
console.log('check-legal OK: ' + PAGES.length + ' pages, links in the loading screen, main menu, Premium and Settings');
