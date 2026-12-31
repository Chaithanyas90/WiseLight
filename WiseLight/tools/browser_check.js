// Browser check for Full Stack lesson pages (Standard Requirement, section 6 "Browser").
//   node tools/browser_check.js                      all phases under shared/modules/full-stack
//   node tools/browser_check.js <folder> [...]       folders relative to the site root
// Needs Node and Playwright with Chromium. Serves the site itself; blocks every outside host.
// Checks each day page: no script error, every tab opens, collapsed blocks start closed,
// a runner starts, and no sideways scrolling when loaded at phone width (375px).
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..');
const MIME = { html: 'text/html', js: 'application/javascript', css: 'text/css', svg: 'image/svg+xml', json: 'application/json', ttf: 'font/ttf' };

const folders = process.argv.slice(2).length ? process.argv.slice(2)
  : fs.readdirSync(path.join(ROOT, 'shared/modules/full-stack')).filter(f => f.startsWith('phase-')).map(f => 'shared/modules/full-stack/' + f);
const pages = folders.flatMap(f => fs.readdirSync(path.join(ROOT, f)).filter(n => /^day-\d+\.html$/.test(n)).sort().map(n => f.replace(/\/$/, '') + '/' + n));

const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(ROOT + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[file.split('.').pop()] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

server.listen(0, '127.0.0.1', async () => {
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport: { width: 375, height: 667 }, isMobile: true, hasTouch: true });
  let bad = 0;
  for (const u of pages) {
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.route(url => !url.href.startsWith(base), r => r.abort());
    await page.goto(base + u + '?c=fs-java', { waitUntil: 'load' });
    await page.waitForTimeout(250);
    const info = await page.evaluate(() => ({
      tabs: [...document.querySelectorAll('.section-tabs .tab-btn')].map(b => b.id),
      open: document.querySelectorAll('details.disclosure[open]').length,
      runners: (window.WLWeb && window.WLWeb.runners || []).length
    }));
    if (info.tabs.length < 4) errors.push('expected 4 or 5 tabs, found ' + info.tabs.length);
    if (info.open) errors.push('a collapsed block starts open');
    if (!info.runners) errors.push('no code runner started');
    for (const t of info.tabs) {
      await page.click('#' + t);
      await page.waitForTimeout(60);
      const state = await page.evaluate(id => {
        const g = document.getElementById(id.replace('tabbtn-', 'tab-'));
        return { shown: !!g && g.offsetHeight > 0, width: document.documentElement.scrollWidth };
      }, t);
      if (!state.shown) errors.push('tab does not open: ' + t);
      if (state.width > 376) errors.push('sideways scroll on ' + t + ': ' + state.width + 'px');
    }
    if (errors.length) { bad++; console.log(u, errors.slice(0, 4)); }
    await page.close();
  }
  console.log(`${pages.length} pages checked, ${bad} with problems`);
  await browser.close();
  server.close();
  process.exitCode = bad ? 1 : 0;
});
