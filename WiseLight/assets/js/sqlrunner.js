/* WiseLight SQL runner (v1)
 * Turns .code-block[data-wl-sql] into an editable SQL console backed by SQLite (sql.js, WebAssembly).
 * - Every run starts from a fresh copy of the lesson sample database (window.WL_SQL_SEED),
 *   unless the block has data-wl-db="empty". Optional extra setup SQL: data-wl-setup="...".
 * - Queries run inside a Web Worker, so a runaway query can be stopped (10 s limit).
 * - Results are shown as tables, one per statement.
 * - data-wl-mode="uc": Unity Catalog mode (assets/js/sql-uc.js): 3-level names, grants, row filters, masks.
 * Reuses the .wl-run look from pyrunner.css.
 */
(function () {
  'use strict';
  var CDN = 'https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/';
  var MAX_ROWS = 200, TIME_LIMIT = 10000;
  var SCRIPT_SRC = (document.currentScript && document.currentScript.src) || '';
  var UC_URL = (SCRIPT_SRC ? SCRIPT_SRC.replace(/sqlrunner\.js.*$/, '') : new URL('../assets/js/', location.href).href) + 'sql-uc.js?v=1';

  var WORKER_SRC = [
    "importScripts('" + CDN + "sql-wasm.js');",
    "var ready = initSqlJs({ locateFile: function (f) { return '" + CDN + "' + f; } });",
    'function build(SQL, m) {',
    '  var db = new SQL.Database();',
    '  if (m.seed) db.exec(m.seed);',
    '  if (m.setup) db.exec(m.setup);',
    '  return db;',
    '}',
    'function schema(db) {',
    "  var t = db.exec(\"SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name\");",
    '  var names = t.length ? t[0].values.map(function (r) { return r[0]; }) : [];',
    '  return names.map(function (n) {',
    "    var q = '\"' + n.replace(/\"/g, '\"\"') + '\"';",
    "    var cols = db.exec('PRAGMA table_info(' + q + ')');",
    "    var cnt = db.exec('SELECT COUNT(*) FROM ' + q);",
    '    return { name: n, columns: cols.length ? cols[0].values.map(function (r) { return r[1] + (r[2] ? " " + r[2] : ""); }) : [], rows: cnt[0].values[0][0] };',
    '  });',
    '}',
    'onmessage = async function (e) {',
    '  var m = e.data, t0 = Date.now(), db;',
    '  try {',
    '    var SQL = await ready;',
    "    postMessage({ type: 'status', text: 'running' });",
    "    if (m.mode === 'uc') {",
    "      if (!self.WLUC) importScripts(m.ucUrl);",
    '      db = new SQL.Database();',
    "      db.create_function('wl_hash', function (x) { var h = 0, s = String(x); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return ('00000000' + h.toString(16)).slice(-8) + '\u2026'; });",
    '      var adp = { query: function (sql, max) {',
    '        var st = db.prepare(sql), cols = st.getColumnNames(), rows = [], more = false;',
    '        while (st.step()) { if (!max || rows.length < max) rows.push(st.get()); else { more = true; break; } }',
    '        st.free();',
    '        return cols.length ? { columns: cols, rows: rows, more: more } : { changed: db.getRowsModified() };',
    '      } };',
    "      var u = WLUC.run(adp, m.setup, m.op === 'schema' ? '' : m.sql, { maxRows: m.maxRows });",
    "      if (m.op === 'schema') postMessage({ type: 'schema', tables: WLUC.tables(u.state, adp) });",
    "      else postMessage({ type: 'done', results: u.results, error: u.error, tables: WLUC.tables(u.state, adp), ms: Date.now() - t0 });",
    '      db.close();',
    '      return;',
    '    }',
    '    db = build(SQL, m);',
    "    if (m.op === 'schema') { postMessage({ type: 'schema', tables: schema(db) }); db.close(); return; }",
    '    var results = [], err = null;',
    '    try {',
    '      for (var it = db.iterateStatements(m.sql), r = it.next(); !r.done; r = it.next()) {',
    '        var st = r.value, sqlText = st.getSQL(), cols = st.getColumnNames(), rows = [], more = false;',
    '        while (st.step()) { if (rows.length < m.maxRows) rows.push(st.get()); else { more = true; break; } }',
    '        st.free();',
    '        results.push(cols.length ? { sql: sqlText, columns: cols, rows: rows, more: more } : { sql: sqlText, changed: db.getRowsModified() });',
    '      }',
    '    } catch (x) { err = String(x && x.message || x); }',
    "    postMessage({ type: 'done', results: results, error: err, tables: schema(db), ms: Date.now() - t0 });",
    '    db.close();',
    '  } catch (x) {',
    "    postMessage({ type: 'fatal', error: String(x && x.message || x) });",
    '  }',
    '};'
  ].join('\n');

  var worker = null, current = null, timer = null;
  function getWorker() {
    if (worker) return worker;
    var url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
    worker = new Worker(url);
    worker.onmessage = function (e) { if (current) current.onMessage(e.data); };
    worker.onerror = function (e) {
      if (current) current.onMessage({ type: 'fatal', error: 'The SQL engine could not load. Check your internet connection (it downloads SQLite from cdn.jsdelivr.net the first time) and try again.' });
      e.preventDefault && e.preventDefault();
      killWorker();
    };
    return worker;
  }
  function killWorker() { if (worker) { worker.terminate(); worker = null; } }

  /* ---------- SQL highlighting (uses the .wl-t-* token colours from pyrunner.css) ---------- */
  var KW = new Set(('select from where and or not in is null like between as on join inner left right full outer cross union all ' +
    'distinct group by order having limit offset asc desc case when then else end insert into values update set delete create table ' +
    'view index drop alter add column primary key foreign references unique default check with recursive exists if replace begin ' +
    'commit rollback transaction over partition rows range preceding following current row cast integer text real numeric boolean ' +
    'date varchar int char decimal true false intersect except glob escape using natural collate nocase autoincrement').split(' '));
  var FN = new Set('count sum avg min max round upper lower length trim ltrim rtrim substr substring replace coalesce ifnull nullif abs date time datetime strftime julianday printf instr row_number rank dense_rank lag lead ntile first_value last_value group_concat total typeof random cast iif'.split(' '));
  var TOKEN = /(--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^']|'')*'?)|(\b\d+(?:\.\d+)?\b)|("(?:[^"]|"")*"?)|([A-Za-z_][A-Za-z0-9_]*)/g;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function highlight(code) {
    var out = '', last = 0, m;
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(code))) {
      out += esc(code.slice(last, m.index));
      var t = m[0], lw = t.toLowerCase(), cls = '';
      if (m[1]) cls = 'c'; else if (m[2]) cls = 's'; else if (m[3]) cls = 'n'; else if (m[4]) cls = 'd';
      else if (KW.has(lw)) cls = 'k';
      else if (FN.has(lw) && code.charAt(TOKEN.lastIndex) === '(') cls = 'b';
      out += cls ? '<span class="wl-t-' + cls + '">' + esc(t) + '</span>' : esc(t);
      last = TOKEN.lastIndex;
    }
    return out + esc(code.slice(last));
  }

  function findTitle(block) {
    var el = block.previousElementSibling, hops = 0;
    while (el && hops < 3) {
      if (/^H[2-5]$/.test(el.tagName)) return el.textContent.trim();
      if (el.classList && (el.classList.contains('code-block') || el.classList.contains('wl-run'))) break;
      el = el.previousElementSibling; hops++;
    }
    return '';
  }
  function fmtCell(v) {
    if (v === null || v === undefined) return '<span class="wl-sql-null">NULL</span>';
    if (v instanceof Uint8Array) return '<span class="wl-sql-null">BLOB ' + v.length + ' B</span>';
    return esc(v);
  }
  function shortSql(s) {
    var t = String(s || '').replace(/--[^\n]*/g, '').replace(/\s+/g, ' ').trim();
    return t.length > 90 ? t.slice(0, 87) + '\u2026' : t;
  }

  var runners = [];
  function Runner(block, index) {
    var pre = block.querySelector('pre');
    this.original = (pre ? pre.textContent : '').replace(/\s+$/, '');
    this.seed = block.getAttribute('data-wl-db') === 'empty' ? '' : (window.WL_SQL_SEED || '');
    this.setup = block.getAttribute('data-wl-setup') || '';
    this.mode = block.getAttribute('data-wl-mode') || '';
    if (this.mode === 'uc') this.seed = '';
    var title = findTitle(block) || 'SQL example';
    var id = 'wlsql-' + index;
    var root = document.createElement('div');
    root.className = 'wl-run wl-sql';
    root.id = id;
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Runnable SQL example: ' + title);
    var dbLabel = this.seed ? 'Sample database' : 'Empty database';
    root.innerHTML =
      '<div class="wl-run-head">' +
        '<span class="wl-run-pill wl-sql-pill">SQL</span>' +
        '<span class="wl-run-title">' + esc(title) + '</span>' +
        '<span class="wl-run-fname">SQLite \u00b7 ' + dbLabel + '</span>' +
        '<span class="wl-run-head-actions">' +
          '<button type="button" class="wl-run-icon" data-act="tables" aria-expanded="false">\u25A6 Tables</button>' +
          '<button type="button" class="wl-run-icon" data-act="copy" aria-label="Copy SQL">Copy</button>' +
          '<button type="button" class="wl-run-icon" data-act="expand" aria-expanded="false">\u2922 Expand</button>' +
        '</span>' +
      '</div>' +
      '<div class="wl-sql-schema" hidden></div>' +
      '<div class="wl-run-editor">' +
        '<div class="wl-run-layer">' +
          '<div class="wl-run-gutter" aria-hidden="true"></div>' +
          '<div class="wl-run-code">' +
            '<pre class="wl-run-hl" aria-hidden="true"><code></code></pre>' +
            '<textarea class="wl-run-input" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" ' +
              'aria-label="SQL editor: ' + esc(title) + '" aria-describedby="' + id + '-kbd"></textarea>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="wl-run-bar">' +
        '<button type="button" class="wl-run-btn" data-act="run"><span aria-hidden="true">\u25B7</span> Run SQL</button>' +
        '<button type="button" class="wl-run-stop" data-act="stop" hidden>\u25A0 Stop</button>' +
        '<span class="wl-run-status" aria-live="polite"></span>' +
        '<button type="button" class="wl-run-reset" data-act="reset"><span aria-hidden="true">\u21BA</span> Reset</button>' +
      '</div>' +
      '<p class="wl-run-kbd" id="' + id + '-kbd"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> runs the SQL. Each run starts from a fresh copy of the ' + (this.seed ? 'sample database' : 'empty database') + ', so you cannot break anything. To leave the editor with the keyboard, press <kbd>Esc</kbd> and then <kbd>Tab</kbd>.</p>' +
      '<div class="wl-run-out wl-sql-out" hidden role="log" aria-live="polite" aria-label="Query results"></div>';
    block.parentNode.replaceChild(root, block);
    this.root = root;
    this.ta = root.querySelector('.wl-run-input');
    this.hl = root.querySelector('.wl-run-hl code');
    this.gutter = root.querySelector('.wl-run-gutter');
    this.out = root.querySelector('.wl-sql-out');
    this.schemaEl = root.querySelector('.wl-sql-schema');
    this.statusEl = root.querySelector('.wl-run-status');
    this.runBtn = root.querySelector('[data-act="run"]');
    this.stopBtn = root.querySelector('[data-act="stop"]');
    this.expandBtn = root.querySelector('[data-act="expand"]');
    this.tablesBtn = root.querySelector('[data-act="tables"]');
    this.escMode = false;
    this.ta.value = this.original;
    this.update();
    this.bind();
  }

  Runner.prototype.update = function () {
    var v = this.ta.value;
    this.hl.innerHTML = highlight(v) + '\n';
    var n = v.split('\n').length, g = '';
    for (var i = 1; i <= n; i++) g += i + '\n';
    this.gutter.textContent = g;
  };
  Runner.prototype.insert = function (text) {
    var ta = this.ta, ok = false;
    ta.focus();
    try { ok = document.execCommand && document.execCommand('insertText', false, text); } catch (e) { ok = false; }
    if (!ok) ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
    this.update();
  };
  Runner.prototype.bind = function () {
    var self = this, ta = this.ta;
    ta.addEventListener('input', function () { self.update(); });
    ta.addEventListener('scroll', function () {
      self.hl.parentNode.scrollTop = ta.scrollTop; self.hl.parentNode.scrollLeft = ta.scrollLeft;
    });
    ta.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); self.run(); return; }
      if (e.key === 'Escape') {
        if (self.escMode && self.root.classList.contains('wl-run--full')) self.toggleExpand(false);
        self.escMode = true; return;
      }
      if (e.key === 'Tab') {
        if (self.escMode) { self.escMode = false; return; }
        e.preventDefault(); self.insert('  '); return;
      }
      self.escMode = false;
    });
    this.root.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn || !self.root.contains(btn)) return;
      var act = btn.getAttribute('data-act');
      if (act === 'run') self.run();
      else if (act === 'stop') self.stop('Stopped.');
      else if (act === 'reset') self.reset();
      else if (act === 'expand') self.toggleExpand();
      else if (act === 'tables') self.toggleTables();
      else if (act === 'copy') self.copy(btn);
      else if (act === 'preview') {
        var q = 'SELECT * FROM "' + btn.getAttribute('data-table').replace(/"/g, '""') + '" LIMIT 10;';
        /* An empty-database console only has the tables its own SQL creates, so run that SQL first. */
        if (self.mode === 'uc') { self.run('SELECT * FROM ' + btn.getAttribute('data-table').replace(/[^\w.]/g, '') + ' LIMIT 10;', true); return; }
        self.run(self.seed ? q : self.ta.value + '\n;\n' + q, true);
      }
    });
  };
  Runner.prototype.copy = function (btn) {
    var text = this.ta.value, done = function () { var o = btn.textContent; btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = o; }, 1200); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
    else { this.ta.select(); try { document.execCommand('copy'); } catch (e) {} done(); }
  };
  Runner.prototype.toggleExpand = function (force) {
    var on = typeof force === 'boolean' ? force : !this.root.classList.contains('wl-run--full');
    this.root.classList.toggle('wl-run--full', on);
    document.body.classList.toggle('wl-run-noscroll', on);
    this.expandBtn.setAttribute('aria-expanded', String(on));
    this.expandBtn.textContent = on ? '\u2921 Collapse' : '\u2922 Expand';
    if (on) this.ta.focus();
  };
  Runner.prototype.toggleTables = function () {
    var open = this.schemaEl.hidden;
    this.schemaEl.hidden = !open;
    this.tablesBtn.setAttribute('aria-expanded', String(open));
    if (open && !this.schemaLoaded) { this.schemaEl.innerHTML = '<p class="wl-sql-note">Loading tables\u2026</p>'; this.send({ op: 'schema' }); }
  };
  Runner.prototype.renderSchema = function (tables) {
    this.schemaLoaded = true;
    if (!tables.length) { this.schemaEl.innerHTML = '<p class="wl-sql-note">This console starts with an empty database. Create your own tables with CREATE TABLE.</p>'; return; }
    this.schemaEl.innerHTML = '<p class="wl-sql-note">Tables in this database. Select a name to preview its first 10 rows.</p><ul class="wl-sql-tables">' +
      tables.map(function (t) {
        return '<li><button type="button" class="wl-sql-tname" data-act="preview" data-table="' + esc(t.name) + '">' + esc(t.name) + '</button>' +
          '<span class="wl-sql-tmeta">' + t.rows + ' rows</span><span class="wl-sql-tcols">' + t.columns.map(esc).join(', ') + '</span></li>';
      }).join('') + '</ul>';
  };
  Runner.prototype.setStatus = function (text, kind) {
    this.statusEl.textContent = text;
    this.statusEl.className = 'wl-run-status' + (kind ? ' is-' + kind : '');
  };
  Runner.prototype.send = function (msg) {
    var self = this;
    if (current && current !== this) current.stop('');
    current = this;
    msg.seed = this.seed; msg.setup = this.setup; msg.maxRows = MAX_ROWS;
    if (this.mode === 'uc') { msg.mode = 'uc'; msg.ucUrl = UC_URL; }
    try { getWorker().postMessage(msg); }
    catch (e) { this.onMessage({ type: 'fatal', error: 'Your browser blocked the SQL engine (' + e.message + ').' }); return; }
    clearTimeout(timer);
    timer = setTimeout(function () { if (current === self) self.stop('Stopped after ' + (TIME_LIMIT / 1000) + ' s. Check for a query that never ends, such as a recursive CTE without a stop condition.'); }, TIME_LIMIT + 20000);
    this.busy = msg.op !== 'schema';
    if (this.busy) {
      this.runBtn.disabled = true; this.stopBtn.hidden = false;
      this.setStatus(worker && worker.__ready ? 'Running\u2026' : 'Loading SQLite (first run only)\u2026');
    }
  };
  Runner.prototype.run = function (sql, onlyLast) {
    this.t0 = Date.now();
    this.onlyLast = !!onlyLast;
    this.send({ op: 'run', sql: typeof sql === 'string' ? sql : this.ta.value });
  };
  Runner.prototype.stop = function (msg) {
    clearTimeout(timer);
    killWorker();
    if (current === this) current = null;
    this.runBtn.disabled = false; this.stopBtn.hidden = true; this.busy = false;
    if (msg) this.setStatus(msg, 'err');
  };
  Runner.prototype.finish = function () {
    clearTimeout(timer);
    if (current === this) current = null;
    this.runBtn.disabled = false; this.stopBtn.hidden = true; this.busy = false;
  };
  Runner.prototype.onMessage = function (m) {
    var self = this;
    if (m.type === 'status') {
      if (worker) worker.__ready = true;
      if (this.busy) { clearTimeout(timer); timer = setTimeout(function () { if (current === self) self.stop('Stopped after ' + (TIME_LIMIT / 1000) + ' s. Check for a query that never ends, such as a recursive CTE without a stop condition.'); }, TIME_LIMIT); this.setStatus('Running\u2026'); }
      return;
    }
    if (m.type === 'schema') { this.renderSchema(m.tables); this.finish(); return; }
    if (m.type === 'fatal') {
      this.finish();
      this.out.hidden = false;
      this.out.innerHTML = '<div class="wl-sql-err">' + esc(m.error) + '</div>';
      this.setStatus('Could not run', 'err');
      return;
    }
    if (m.type !== 'done') return;
    this.finish();
    if (m.tables) this.renderSchema(m.tables);
    var html = '', nRes = 0;
    if (this.onlyLast && !m.error && m.results.length > 1) m.results = m.results.slice(-1);
    m.results.forEach(function (r, i) {
      html += '<div class="wl-sql-res"><div class="wl-sql-stmt"><span class="wl-sql-n">' + (i + 1) + '</span><code>' + esc(shortSql(r.sql)) + '</code></div>';
      if (r.columns) {
        nRes++;
        html += '<div class="wl-sql-grid"><table class="wl-sql-table"><thead><tr>' + r.columns.map(function (c) { return '<th scope="col">' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
          (r.rows.length ? r.rows.map(function (row) { return '<tr>' + row.map(function (v) { return '<td>' + fmtCell(v) + '</td>'; }).join('') + '</tr>'; }).join('')
            : '<tr><td class="wl-sql-empty" colspan="' + r.columns.length + '">No rows match.</td></tr>') +
          '</tbody></table></div><p class="wl-sql-meta">' + r.rows.length + (r.more ? '+ rows (showing the first ' + MAX_ROWS + ')' : (r.rows.length === 1 ? ' row' : ' rows')) + '</p>';
      } else {
        html += '<p class="wl-sql-meta wl-sql-ok">\u2713 ' + (r.message ? esc(r.message) : 'Done') + (r.changed ? ' \u00b7 ' + r.changed + (r.changed === 1 ? ' row' : ' rows') + ' changed' : '') + '</p>';
      }
      html += '</div>';
    });
    if (m.error) html += '<div class="wl-sql-err"><strong>SQL error' + (m.results.length ? ' in statement ' + (m.results.length + 1) : '') + ':</strong> ' + esc(m.error) + '</div>';
    if (!m.results.length && !m.error) html = '<p class="wl-sql-note">Nothing to run. Type a statement such as <code>SELECT * FROM customers;</code></p>';
    this.out.innerHTML = html;
    this.out.hidden = false;
    var secs = ((Date.now() - (this.t0 || Date.now())) / 1000).toFixed(2);
    if (m.error) this.setStatus('Error \u00b7 ' + secs + ' s', 'err');
    else this.setStatus('Finished in ' + secs + ' s \u00b7 ' + m.results.length + (m.results.length === 1 ? ' statement' : ' statements') + (nRes ? ', ' + nRes + ' result ' + (nRes === 1 ? 'table' : 'tables') : ''), 'ok');
  };
  Runner.prototype.reset = function () {
    if (current === this) this.stop('');
    this.ta.value = this.original;
    this.update();
    this.out.innerHTML = ''; this.out.hidden = true;
    this.setStatus('');
  };

  function init() {
    Array.prototype.slice.call(document.querySelectorAll('.code-block[data-wl-sql]')).forEach(function (b) {
      if (!b.querySelector('pre')) return;
      runners.push(new Runner(b, runners.length + 1));
    });
    document.body.classList.toggle('has-wl-sql', runners.length > 0);
  }
  window.WLSqlRunner = { runners: runners, highlight: highlight, WORKER_SRC: WORKER_SRC, CDN: CDN };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
