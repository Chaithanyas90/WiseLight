/* ============================================================
   WiseLight — step-by-step visualizer  |  wlviz.js
   Plays a recording of a code example one line at a time, like a
   video: the running line is highlighted and the variables, the
   output (or the result table) are shown as they were after it.

   Recordings are made at authoring time by tools/build_viz.py and
   stored next to each lesson as day-NN.viz.js:
     window.WL_VIZ_DATA = { "<hash of the code>": { lang, steps: [...] } }
   A block is matched by the hash of its code, so lesson markup does
   not change. Nothing is executed in the browser.
   ============================================================ */
(function () {
  'use strict';
  var DATA = window.WL_VIZ_DATA || {};
  if (!Object.keys(DATA).length) return;

  // stylesheet lives beside this script
  var me = document.currentScript && document.currentScript.src;
  if (me && !document.querySelector('link[data-wlviz]')) {
    var link = document.createElement('link');
    link.rel = 'stylesheet'; link.setAttribute('data-wlviz', '');
    link.href = me.replace(/js\/wlviz\.js.*$/, 'css/wlviz.css?v=1');
    document.head.appendChild(link);
  }

  function norm(t) { return String(t).replace(/\r/g, '').split('\n').map(function (l) { return l.replace(/\s+$/, ''); }).join('\n').replace(/^\n+|\n+$/g, ''); }
  function hash(t) { var h = 5381; for (var i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) >>> 0; return h.toString(36) + '_' + t.length; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  var uid = 0;

  function describe(rec, i) {
    var s = rec.steps[i], prev = i > 0 ? rec.steps[i - 1] : null, next = rec.steps[i + 1], parts = [];
    if (s.n) return s.n;
    if (rec.lang !== 'python') return 'Line ' + s.l + ' runs.';
    var depth = s.f ? s.f.length : 1, fn = s.f ? s.f[s.f.length - 1] : 'main program';
    if (s.b) parts.push('Back in ' + fn + ': line ' + s.l + ' finishes now that ' + s.b + ' has answered.');
    else if (prev && prev.f && prev.f.length < depth) parts.push('Python is now inside ' + fn + ' and runs line ' + s.l + '.');
    else parts.push('Line ' + s.l + ' runs.');
    var before = (prev && prev.f && prev.f.length === depth && prev.f[depth - 1] === fn) ? prev.v : (s.b && prev ? findFrame(rec, i, depth) : {});
    var made = [], changed = [];
    Object.keys(s.v || {}).forEach(function (k) {
      if (!before || !(k in before)) made.push(k); else if (before[k] !== s.v[k]) changed.push(k);
    });
    if (prev || made.length <= 3) {
      made.slice(0, 3).forEach(function (k) { parts.push(s.v[k] === 'function' ? 'Python remembers the function ' + k + ' for later; it does not run it yet.' : s.v[k] === 'class' ? 'Python remembers the class ' + k + '.' : k + ' is created and holds ' + s.v[k] + '.'); });
    }
    changed.slice(0, 3).forEach(function (k) { parts.push(k + ' changes to ' + s.v[k] + '.'); });
    if (s.o) parts.push('It prints: ' + s.o.replace(/\n+$/, '').split('\n').slice(0, 2).join(' / ') + (s.o.split('\n').length > 3 ? ' …' : ''));
    if ('r' in s) parts.push(fn + ' hands back ' + s.r + '.');
    if (s.e) parts.push('Python stops here with an error: ' + s.e);
    if (next && next.f && next.f.length > depth && !s.e) parts.push('This line calls ' + next.f[next.f.length - 1] + ', so Python jumps there next.');
    if (!next) parts.push(rec.truncated ? 'The recording stops here; the program carries on in the same way.' : s.e ? '' : 'That was the last line. The program is finished.');
    return parts.join(' ');
  }
  function findFrame(rec, i, depth) {
    for (var j = i - 1; j >= 0; j--) { var f = rec.steps[j].f || []; if (f.length === depth) return rec.steps[j].v; if (f.length < depth) break; }
    return {};
  }

  function build(block, pre, rec) {
    var id = 'wlviz' + (++uid), lines = norm(pre.textContent).split('\n');
    var open = el('button', 'wlviz-open'); open.type = 'button';
    open.innerHTML = '<span aria-hidden="true">▶</span> Watch it run, line by line';
    open.setAttribute('aria-expanded', 'false'); open.setAttribute('aria-controls', id);
    var box = el('div', 'wlviz'); box.id = id; box.hidden = true;
    box.setAttribute('role', 'region'); box.setAttribute('aria-label', 'Step-by-step run of this example');

    var head = el('div', 'wlviz-head');
    head.appendChild(el('strong', null, 'Watch it run'));
    head.appendChild(el('span', null, 'A recording of this example, one line at a time. Nothing to install. Press Play, or step with the arrow keys.'));
    var body = el('div', 'wlviz-body');
    var code = el('div', 'wlviz-code'); code.setAttribute('aria-hidden', 'true');
    var lineEls = lines.map(function (t, i) {
      var row = el('div', 'wlviz-line'); row.appendChild(el('span', 'n', String(i + 1))); row.appendChild(el('span', 'c', t || ' ')); code.appendChild(row); return row;
    });
    var side = el('div', 'wlviz-side');
    var stackBox = el('div'), varsBox = el('div'), outBox = el('div'), gridBox = el('div');
    side.appendChild(stackBox); side.appendChild(varsBox); side.appendChild(gridBox); side.appendChild(outBox);
    body.appendChild(code); body.appendChild(side);
    var say = el('div', 'wlviz-say'); say.setAttribute('aria-live', 'polite');
    var ctl = el('div', 'wlviz-ctl');
    function btn(label, aria, cls) { var b = el('button', cls, label); b.type = 'button'; b.setAttribute('aria-label', aria); ctl.appendChild(b); return b; }
    var bFirst = btn('⏮', 'Back to the start'), bPrev = btn('◀ Back', 'Previous step'), bPlay = btn('▶ Play', 'Play', 'primary'), bNext = btn('Next ▶', 'Next step');
    var range = el('input'); range.type = 'range'; range.min = 0; range.max = rec.steps.length - 1; range.value = 0; range.setAttribute('aria-label', 'Step'); ctl.appendChild(range);
    var count = el('span', 'wlviz-count'); ctl.appendChild(count);
    var speed = el('select'); speed.setAttribute('aria-label', 'Playback speed');
    [['2200', 'Slow'], ['1300', 'Normal'], ['650', 'Fast']].forEach(function (o) { var op = el('option', null, o[1]); op.value = o[0]; if (o[0] === '1300') op.selected = true; speed.appendChild(op); });
    ctl.appendChild(speed);
    box.appendChild(head); box.appendChild(body); box.appendChild(say); box.appendChild(ctl);

    var at = 0, timer = null, hasOut = rec.steps.some(function (x) { return x.o || x.e; });
    function stop() { if (timer) { clearInterval(timer); timer = null; } bPlay.textContent = '▶ Play'; bPlay.setAttribute('aria-label', 'Play'); }
    function play() {
      if (at >= rec.steps.length - 1) at = 0;
      bPlay.textContent = '⏸ Pause'; bPlay.setAttribute('aria-label', 'Pause'); show(at);
      timer = setInterval(function () { if (at >= rec.steps.length - 1) { stop(); return; } show(at + 1); }, +speed.value);
    }
    function show(i) {
      at = Math.max(0, Math.min(rec.steps.length - 1, i));
      var s = rec.steps[at], seen = {};
      for (var k = 0; k < at; k++) seen[rec.steps[k].l] = 1;
      var from = s.l, to = s.l2 || s.l;
      lineEls.forEach(function (r, n) { var ln = n + 1; r.className = 'wlviz-line' + (ln >= from && ln <= to ? ' now' : seen[ln] ? ' done' : ''); });
      var cur = lineEls[from - 1];
      if (cur) { var top = cur.offsetTop - code.clientHeight / 2 + 12; code.scrollTop = Math.max(0, top); }

      stackBox.innerHTML = ''; varsBox.innerHTML = ''; outBox.innerHTML = ''; gridBox.innerHTML = '';
      if (s.f) { stackBox.appendChild(el('h4', null, 'Where Python is')); stackBox.appendChild(el('div', 'wlviz-stack', s.f.join('  →  '))); }
      if (s.v) {
        var prevSame = null;
        for (var j = at - 1; j >= 0; j--) { var pf = rec.steps[j].f || []; if (pf.length === s.f.length && pf[pf.length - 1] === s.f[s.f.length - 1]) { prevSame = rec.steps[j].v; break; } if (pf.length < s.f.length) break; }
        var title = s.f && s.f.length > 1 ? 'Variables inside ' + s.f[s.f.length - 1] : 'Variables';
        varsBox.appendChild(el('h4', null, title));
        var names = Object.keys(s.v).filter(function (n) { return s.v[n] !== 'function' && s.v[n] !== 'class'; });
        if (!names.length) varsBox.appendChild(el('div', 'wlviz-empty', 'No variables yet.'));
        else {
          var tb = el('table', 'wlviz-vars');
          names.forEach(function (n) {
            var tr = el('tr'); if (!prevSame || prevSame[n] !== s.v[n]) tr.className = 'changed';
            tr.appendChild(el('td', null, n)); tr.appendChild(el('td', null, s.v[n])); tb.appendChild(tr);
          });
          varsBox.appendChild(tb);
        }
        if (s.g) {
          var gn = Object.keys(s.g).filter(function (n) { return s.g[n] !== 'function' && s.g[n] !== 'class'; });
          if (gn.length) {
            varsBox.appendChild(el('h4', null, 'Variables in the main program')).style.marginTop = '10px';
            var tg = el('table', 'wlviz-vars');
            gn.forEach(function (n) { var tr = el('tr'); tr.appendChild(el('td', null, n)); tr.appendChild(el('td', null, s.g[n])); tg.appendChild(tr); });
            varsBox.appendChild(tg);
          }
        }
      }
      if (s.t) {
        gridBox.appendChild(el('h4', null, s.t.title || 'Result'));
        var wrap = el('div', 'wlviz-grid'), t = el('table'), hr = el('tr');
        s.t.cols.forEach(function (c) { hr.appendChild(el('th', null, c)); }); t.appendChild(hr);
        s.t.rows.forEach(function (r) { var tr = el('tr'); r.forEach(function (c) { tr.appendChild(el('td', null, c === null ? 'NULL' : String(c))); }); t.appendChild(tr); });
        wrap.appendChild(t); gridBox.appendChild(wrap);
        if (s.t.more) gridBox.appendChild(el('div', 'wlviz-empty', '… and ' + s.t.more + ' more row' + (s.t.more === 1 ? '' : 's')));
      }
      var soFar = ''; for (var m = 0; m < at; m++) soFar += rec.steps[m].o || '';
      if (!hasOut) { say.textContent = describe(rec, at); range.value = at; count.textContent = 'Step ' + (at + 1) + ' of ' + rec.steps.length; bFirst.disabled = bPrev.disabled = at === 0; bNext.disabled = at === rec.steps.length - 1; return; }
      outBox.appendChild(el('h4', null, rec.outTitle || 'Output so far'));
      var out = el('pre', 'wlviz-out');
      if (soFar) out.appendChild(document.createTextNode(soFar));
      if (s.o) out.appendChild(el('span', 'new', s.o));
      if (s.e) out.appendChild(el('span', 'err', (soFar || s.o ? '\n' : '') + s.e));
      if (!soFar && !s.o && !s.e) out.appendChild(el('span', 'wlviz-empty', 'Nothing printed yet.'));
      outBox.appendChild(out); out.scrollTop = out.scrollHeight;

      say.textContent = describe(rec, at);
      range.value = at; count.textContent = 'Step ' + (at + 1) + ' of ' + rec.steps.length;
      bFirst.disabled = bPrev.disabled = at === 0; bNext.disabled = at === rec.steps.length - 1;
    }
    bFirst.addEventListener('click', function () { stop(); show(0); });
    bPrev.addEventListener('click', function () { stop(); show(at - 1); });
    bNext.addEventListener('click', function () { stop(); show(at + 1); });
    bPlay.addEventListener('click', function () { if (timer) stop(); else play(); });
    range.addEventListener('input', function () { stop(); show(+range.value); });
    speed.addEventListener('change', function () { if (timer) { stop(); play(); } });
    box.addEventListener('keydown', function (e) {
      if (e.target === range || e.target === speed) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); stop(); show(at + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); stop(); show(at - 1); }
    });
    open.addEventListener('click', function () {
      var willOpen = box.hidden; box.hidden = !willOpen; open.setAttribute('aria-expanded', String(willOpen));
      open.innerHTML = willOpen ? '<span aria-hidden="true">✕</span> Close the step-by-step view' : '<span aria-hidden="true">▶</span> Watch it run, line by line';
      if (willOpen) show(at); else stop();
    });
    block.parentNode.insertBefore(open, block.nextSibling);
    open.parentNode.insertBefore(box, open.nextSibling);
  }

  function init() {
    document.querySelectorAll('.code-block pre').forEach(function (pre) {
      var block = pre.closest('.code-block');
      if (!block || block.dataset.wlviz) return;
      var rec = DATA[hash(norm(pre.textContent))];
      if (!rec || !rec.steps || rec.steps.length < 2) return;
      block.dataset.wlviz = '1';
      build(block, pre, rec);
    });
  }
  window.WLViz = { init: init, hash: function (t) { return hash(norm(t)); } };
  // Run before the code runners rewrite <pre> into editors.
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
