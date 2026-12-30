// Audit Phase 1 day pages in headless Chromium.
// usage: node audit.js <tests_dir> <out.json> [csp] day...   (tests_dir/dNN.json from fs_phase1_gen.tests_for)
const fs = require('fs');
const { launch, page } = require('./wr_test.js');
const [testsDir, outFile, ...rest] = process.argv.slice(2);
const csp = rest[0] === 'csp'; const days = (csp ? rest.slice(1) : rest).map(Number);
// app.js LESSON_TABS regroups the 14 source sections (source order is checked in Python) into Learn / Practice / Revision / Test.
const EXPECTED = ['objectives','theory','visual','checkpoint','code','practice','assignments','mistakes','summary','cheatsheet','flashcards','quiz','answers','interview'];
const norm = s => String(s).replace(/\s+/g, ' ').trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await launch(); const results = {};
  for (const day of days) {
    const nn = String(day).padStart(2, '0'); const r = { day, problems: [], tests: [] };
    const p = await page(browser, { csp });
    try {
      await p.goto(`http://wl.test/shared/modules/full-stack/phase-01_Common_Foundation/day-${nn}.html?c=fs-java`, { waitUntil: 'load', timeout: 60000 });
      await p.waitForFunction(() => window.WLWeb && WLWeb.runners && WLWeb.runners.length > 0, { timeout: 20000 });
      const info = await p.evaluate(() => ({
        panes: (() => { const ids = new Set(['objectives','theory','visual','checkpoint','code','practice','assignments','quiz','answers','interview','mistakes','summary','cheatsheet','flashcards','resources']);
          const seen = []; document.querySelectorAll('[id]').forEach(x => { if (ids.has(x.id) && !seen.includes(x.id)) seen.push(x.id); }); return seen; })(),
        groups: [...document.querySelectorAll('[id^="tab-"]')].map(x => x.id),
        obj: document.querySelectorAll('#objectives .obj-item').length,
        theory: document.querySelectorAll('#theory .section-block').length - 1,
        terms: document.querySelectorAll('#theory dl.wl-terms dt').length,
        iq: document.querySelectorAll('#interview .iq-item').length,
        quizQ: document.querySelectorAll('.quiz-q').length,
        fc: (window.FLASHCARD_DATA || []).length,
        runners: WLWeb.runners.length,
        text: document.body.innerText
      }));
      Object.assign(r, { groups: info.groups, panes: info.panes.length, obj: info.obj, theory: info.theory, terms: info.terms, iq: info.iq, fc: info.fc, runners: info.runners });
      const order = info.panes.filter(x => x !== 'resources');
      if (JSON.stringify(order) !== JSON.stringify(EXPECTED)) r.problems.push('pane order ' + order.join(','));
      if (info.obj !== 4) r.problems.push('objectives ' + info.obj);
      if (info.theory < 4 || info.theory > 6) r.problems.push('theory ' + info.theory);
      if (info.iq !== 3) r.problems.push('interview ' + info.iq);
      if (info.quizQ !== 5) r.problems.push('quiz ' + info.quizQ);
      if (/```|\[\[KEEP|wiselight\.dev/i.test(info.text)) r.problems.push('artifact text');
      // quiz: pick correct answers then submit
      const quiz = await p.evaluate(async () => {
        document.querySelectorAll('.quiz-q').forEach(q => { const o = q.querySelector('.quiz-opt[data-correct="true"]'); o && o.click(); });
        const b = document.getElementById('quizSubmit'); b && b.click();
        await new Promise(r => setTimeout(r, 300));
        return (document.getElementById('quizResult') || {}).innerText || '';
      });
      r.quiz = norm(quiz); if (!/5\s*\/\s*5/.test(quiz)) r.problems.push('quiz result ' + r.quiz);
      // runnable checks
      const tests = JSON.parse(fs.readFileSync(`${testsDir}/d${nn}.json`, 'utf8'));
      for (const t of tests) {
        const out = await p.evaluate(async (t) => {
          const R = WLWeb.runners[0];
          R.reset && R.reset();
          if (t.code != null) {
            let i = 0;
            if (t.pane && t.pane !== 'code') { i = R.panes.findIndex(x => x.lang === t.pane); if (i < 0) return { err: 'no pane ' + t.pane + ' (have ' + R.panes.map(x => x.lang).join(',') + ')' }; }
            R.panes[i].value = t.code; if (R.cur === i) R.ta.value = t.code; R.update && R.update();
          }
          try { await R.run(); } catch (e) { return { err: 'run threw ' + e }; }
          const want = t.expect.replace(/\s+/g, ' ').trim();
          for (let k = 0; k < 40; k++) {
            const txt = (R.outEl.innerText || '').replace(/\s+/g, ' ');
            if (txt.includes(want)) break;
            await new Promise(r => setTimeout(r, 150));
          }
          return { out: R.outEl.innerText || '', status: R.statusEl ? R.statusEl.innerText : '' };
        }, t);
        const ok = !out.err && norm(out.out).includes(norm(t.expect));
        r.tests.push({ name: t.name, ok, expect: t.expect, out: (out.err || out.out).slice(0, 600) });
        if (!ok) r.problems.push('test ' + t.name);
      }
      const errs = p.errors.concat(p.consoleMsgs).filter(e => !/ERR_INTERNET_DISCONNECTED|net::|Failed to load resource/.test(e));
      if (errs.length) { r.problems.push('js errors'); r.errors = errs.slice(0, 5); }
    } catch (e) { r.problems.push('crash ' + String(e.message || e).slice(0, 200)); }
    await p.close(); results[day] = r;
    console.log(day, r.problems.length ? 'FAIL ' + r.problems.join(' | ') : 'OK');
  }
  await browser.close();
  fs.writeFileSync(outFile, JSON.stringify(results, null, 1));
})();
