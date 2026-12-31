/* ============================================================
   WiseLight - in-browser Python runner (Pyodide, Web Worker)
   Turns every Python code example on the page into an editable,
   runnable editor with live output. Sample data files are created
   in a virtual file system before every run.
   ============================================================ */
(function () {
  'use strict';

  var PYODIDE_VERSION = '0.26.4';
  var CDN = 'https://cdn.jsdelivr.net/pyodide/v' + PYODIDE_VERSION + '/full/';
  var RUN_TIMEOUT_MS = 60000;

  /* ---------- Stand-in packages (loaded only when the code imports them) ---------- */
  var SCRIPT_SRC = (document.currentScript && document.currentScript.src) || '';
  var ASSET_BASE = SCRIPT_SRC ? SCRIPT_SRC.replace(/js\/pyrunner\.js.*$/, '') : '../assets/';
  var SHIMS = [
    { name: 'airflow', test: /^\s*(?:from|import)\s+airflow\b/m, url: ASSET_BASE + 'py/airflow-shim.json?v=1',
      imports: function (code) { return 'import sqlite3' + (/get_pandas_df/.test(code) ? '\nimport pandas' : ''); } }
  ];
  var shimCache = {};
  function loadShims(code, files, done) {
    var all = code + '\n' + Object.keys(files).map(function (k) { return /\.py$/.test(k) ? files[k] : ''; }).join('\n');
    var need = SHIMS.filter(function (s) { return s.test.test(all); });
    if (!need.length) { done(null, '', null); return; }
    var merged = {}, imports = [], left = need.length, failed = null;
    need.forEach(function (s) {
      var use = function (data) {
        Object.keys(data).forEach(function (k) { merged[k] = data[k]; });
        imports.push(s.imports(all));
        if (--left === 0) done(merged, imports.join('\n'), failed);
      };
      if (shimCache[s.name]) { use(shimCache[s.name]); return; }
      fetch(s.url).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (data) { shimCache[s.name] = data; use(data); })
        .catch(function (err) { failed = 'Could not load the ' + s.name + ' stand-in (' + err.message + ').'; use({}); });
    });
  }

  /* ---------- Sample data (written fresh before every run) ---------- */
  var SAMPLE_FILES = {
    'data/transactions.csv':
      'id,amount,region\n1,1200.50,APAC\n2,830.00,emea\n3,455.25,AMER\n4,2100.00,apac\n5,99.99,Emea\n' +
      '6,1520.75,APAC\n7,610.40,amer\n8,375.00,EMEA\n9,980.10,APAC\n10,1450.00,AMER\n',
    'data/sales.csv':
      'sale_id,region,product,amount,sale_date\nS001,APAC,Laptop,1200.00,2026-01-05\nS002,EMEA,Monitor,320.50,2026-01-05\n' +
      'S003,AMER,Keyboard,45.99,2026-01-06\nS004,APAC,Mouse,25.00,2026-01-06\nS005,EMEA,Laptop,1150.00,2026-01-07\n' +
      'S006,AMER,Monitor,299.00,2026-01-07\n',
    'config/pipeline.json':
      '{\n  "pipeline_name": "sales_etl",\n  "source": "data/transactions.csv",\n  "target": "output/result.json",\n' +
      '  "batch_size": 500,\n  "retries": 3,\n  "regions": ["APAC", "EMEA", "AMER"]\n}\n',
    'data/north.csv':
      '\ufeffsale_id,region,product_code,quantity,unit_price,sale_date,customer_id\nN001,North,P-100,2,19.99,2026-01-05,C001\n' +
      'N002,North,P-200,1,249.00,01/06/2026,C002\n,North,P-300,3,5.50,2026-01-06,C003\nN003,North,P-100,-1,19.99,2026-01-07,C004\n' +
      'N004,North,P-400,4,abc,2026-01-07,C005\nN005,North,P-200,2,249.00,2026-01-08,C001\n',
    'data/south.csv':
      'sale_id,region,product_code,quantity,unit_price,sale_date,customer_id\nS001,South,P-100,5,19.99,2026-01-05,C010\n' +
      'S002,South,P-500,1,1099.00,01/07/2026,C011\nS002,South,P-500,1,1099.00,01/07/2026,C011\nS003,South,P-300,10,5.50,2026-01-08,C012\n',
    'data/west.csv':
      'sale_id,region,product_code,quantity,unit_price,sale_date,customer_id\nW001,West,P-400,2,74.50,2026-01-05,C020\n' +
      'W002,West,P-100,0,19.99,2026-01-06,C021\nW003,West,P-200,1,,2026-01-06,C022\nW004,West,P-300,6,5.50,01/09/2026,C023\n',
    'cleaner.py': String.raw`"""Sample cleaner module (from the Day 7 mini project) used by the Day 13 tests."""
import re

VALID_REGIONS = {"APAC", "EMEA", "AMER", "LATAM"}

def clean_record(raw: str) -> dict:
    """Parse a pipe-delimited customer string into a clean dict."""
    name, email, phone, region = [p.strip() for p in raw.split("|")]
    return {
        "name": " ".join(w.capitalize() for w in name.split()),
        "email": email.lower(),
        "phone": re.sub(r"\D", "", phone),
        "region": region.upper(),
    }

def validate_record(record: dict) -> list:
    """Return a list of error messages (empty list = valid)."""
    errors = []
    if not record.get("name"):
        errors.append("Missing name")
    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[a-z]{2,}", record.get("email", "")):
        errors.append("Invalid email")
    if not re.fullmatch(r"\d{10}", record.get("phone", "")):
        errors.append("Invalid phone (need 10 digits)")
    if record.get("region") not in VALID_REGIONS:
        errors.append("Invalid region")
    return errors

def parse_record(row: dict) -> dict:
    """Cast types; raises ValueError on bad data."""
    return {"id": int(row["id"]), "amount": float(row["amount"]), "region": row["region"].upper()}
`
  };
  var DEFAULT_INPUTS = ['Asha', '28', 'APAC', '100', 'yes'];

  /* ---------- Python harness (runs inside the worker) ---------- */
  var HARNESS = String.raw`
import sys, os, io, json, shutil, traceback, builtins, importlib, logging
os.environ.setdefault('MPLBACKEND', 'Agg')
_WL_IMG = {'.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.svg': 'image/svg+xml'}
_WL_BIN = ('.parquet', '.xlsx', '.xls', '.db', '.sqlite', '.pkl', '.pickle', '.npy', '.npz', '.gz', '.zip', '.avro', '.orc', '.feather', '.pdf')
_WL_WORK = '/home/pyodide/work'
_WL_SHIMS = '/home/pyodide/shims'  # stand-in packages (e.g. airflow), written by the worker on demand

def _wl_snapshot():
    snap = {}
    for base, dirs, files in os.walk('.'):
        dirs[:] = [d for d in dirs if d not in ('__pycache__', '.pytest_cache')]
        for f in files:
            p = os.path.normpath(os.path.join(base, f))
            try:
                snap[p] = (os.path.getmtime(p), os.path.getsize(p))
            except OSError:
                pass
    return snap

def _wl_reset_logging():
    root = logging.getLogger()
    for h in list(root.handlers):
        root.removeHandler(h)
        try:
            h.close()
        except Exception:
            pass
    root.setLevel(logging.WARNING)
    for lg in list(logging.Logger.manager.loggerDict.values()):
        if isinstance(lg, logging.Logger):
            lg.handlers = []
            lg.setLevel(logging.NOTSET)

def _wl_mini_pytest(fname):
    """Small pytest stand-in used only if the real pytest cannot be downloaded."""
    import types, inspect, contextlib, re as _re
    mod = types.ModuleType('pytest')
    def fixture(fn=None, **kw):
        def deco(f):
            f._wl_fixture = True
            return f
        return deco(fn) if callable(fn) else deco
    class _Mark:
        def parametrize(self, names, values, **kw):
            def deco(f):
                ns = [n.strip() for n in names.split(',')] if isinstance(names, str) else list(names)
                f.__dict__.setdefault('_wl_params', []).append((ns, list(values)))
                return f
            return deco
    @contextlib.contextmanager
    def raises(exc, match=None):
        class Info:
            value = None
        info = Info()
        try:
            yield info
        except exc as e:
            info.value = e
            if match and not _re.search(match, str(e)):
                raise AssertionError('Pattern %r not found in %r' % (match, str(e)))
            return
        raise AssertionError('DID NOT RAISE ' + exc.__name__)
    mod.fixture, mod.mark, mod.raises = fixture, _Mark(), raises
    sys.modules['pytest'] = mod
    ns = {'__name__': 'test_module', '__file__': fname}
    with open(fname, encoding='utf-8') as fh:
        exec(compile(fh.read(), fname, 'exec'), ns)
    fixtures = {k: v for k, v in ns.items() if getattr(v, '_wl_fixture', False)}
    passed = failed = 0
    for name, fn in list(ns.items()):
        if not (name.startswith('test_') and callable(fn)):
            continue
        cases = [{}]
        for names, values in reversed(getattr(fn, '_wl_params', [])):
            cases = [dict(c, **dict(zip(names, v if len(names) > 1 else (v,)))) for c in cases for v in values]
        for c in cases:
            label = name + ('[' + '-'.join(str(x) for x in c.values()) + ']' if c else '')
            try:
                args = {p: (c[p] if p in c else fixtures[p]()) for p in inspect.signature(fn).parameters}
                fn(**args)
                passed += 1
                print('PASSED  ' + label)
            except Exception as e:
                failed += 1
                print('FAILED  %s - %s: %s' % (label, type(e).__name__, e))
    print('\n%d passed%s' % (passed, (', %d failed' % failed) if failed else ''))
    return failed == 0

def _wl_run(code, fname, files, stdin_text, is_test):
    os.chdir('/')
    shutil.rmtree(_WL_WORK, ignore_errors=True)
    os.makedirs(_WL_WORK)
    os.chdir(_WL_WORK)
    for path, text in files.items():
        d = os.path.dirname(path)
        if d:
            os.makedirs(d, exist_ok=True)
        with open(path, 'w', encoding='utf-8') as fh:
            fh.write(text)
    os.makedirs('output', exist_ok=True)
    if _WL_WORK not in sys.path:
        sys.path.insert(0, _WL_WORK)
    if os.path.isdir(_WL_SHIMS) and _WL_SHIMS not in sys.path:
        sys.path.append(_WL_SHIMS)
    for name, mod in list(sys.modules.items()):
        f = getattr(mod, '__file__', None) or ''
        if f.startswith(_WL_WORK) or f.startswith(_WL_SHIMS):
            del sys.modules[name]
    importlib.invalidate_caches()
    _wl_reset_logging()

    lines = iter(stdin_text.splitlines())
    real_input = builtins.input
    def fake_input(prompt=''):
        sys.stdout.write(str(prompt))
        try:
            value = next(lines)
        except StopIteration:
            sys.stdout.write('\n')
            raise EOFError('input() needs a value. Add a line to the "Program input" box and run again.')
        sys.stdout.write(value + '\n')
        return value
    builtins.input = fake_input

    before = _wl_snapshot()
    ok = True
    error = ''
    try:
        if is_test:
            try:
                import pytest
                real = hasattr(pytest, 'main')
            except ImportError:
                real = False
            if real:
                rc = pytest.main(['-q', '--color=no', '-p', 'no:cacheprovider', fname])
                ok = (rc == 0)
            else:
                print('(pytest could not be downloaded, so a built-in mini test runner is used)\n')
                ok = _wl_mini_pytest(fname)
        else:
            g = {'__name__': '__main__', '__file__': fname or 'main.py', '__builtins__': builtins}
            exec(compile(code, fname or 'main.py', 'exec'), g)
    except SystemExit as e:
        ok = e.code in (None, 0)
    except BaseException as e:
        ok = False
        te = traceback.TracebackException.from_exception(e)
        te.stack = traceback.StackSummary.from_list(
            [fr for fr in te.stack if fr.filename not in ('<exec>', '<harness>')])
        error = ''.join(te.format())
    finally:
        builtins.input = real_input
        for h in list(logging.getLogger().handlers):
            try:
                h.flush()
            except Exception:
                pass
        sys.stdout.flush()
        sys.stderr.flush()

    after = _wl_snapshot()
    written = []
    for p, sig in sorted(after.items()):
        if before.get(p) == sig or p.endswith('.pyc'):
            continue
        ext = os.path.splitext(p)[1].lower()
        image = ''
        preview = ''
        try:
            if ext in _WL_IMG and sig[1] <= 3000000:
                import base64
                with open(p, 'rb') as fh:
                    image = 'data:' + _WL_IMG[ext] + ';base64,' + base64.b64encode(fh.read()).decode('ascii')
            elif ext in _WL_BIN or ext in _WL_IMG:
                preview = '(binary file - %d bytes; read it back with code to inspect it)' % sig[1]
            else:
                with open(p, 'r', encoding='utf-8', errors='replace') as fh:
                    preview = fh.read(4000)
        except Exception:
            preview = ''
        written.append({'path': p, 'size': sig[1], 'preview': preview, 'image': image, 'new': p not in before})
    return json.dumps({'ok': ok, 'files': written, 'error': error})
`;

  var WORKER_SRC = [
    "importScripts('" + CDN + "pyodide.js');",
    'var HARNESS = ' + JSON.stringify(HARNESS) + ';',
    'var ready = null;',
    'function boot() {',
    '  if (!ready) {',
    "    ready = loadPyodide({ indexURL: '" + CDN + "' }).then(function (p) {",
    '      var d1 = new TextDecoder(), d2 = new TextDecoder();',
    "      p.setStdout({ write: function (b) { postMessage({ type: 'out', text: d1.decode(b, { stream: true }) }); return b.length; } });",
    "      p.setStderr({ write: function (b) { postMessage({ type: 'err', text: d2.decode(b, { stream: true }) }); return b.length; } });",
    "      p.runPython(HARNESS, { filename: '<harness>' });",
    '      return p;',
    '    });',
    '  }',
    '  return ready;',
    '}',
    'onmessage = async function (e) {',
    '  var m = e.data;',
    '  try {',
    "    postMessage({ type: 'status', text: 'loading' });",
    '    var p = await boot();',
    "    postMessage({ type: 'status', text: 'running' });",
    '    if (m.shims) {',
    "      Object.keys(m.shims).forEach(function (rel) {",
    "        var full = '/home/pyodide/shims/' + rel;",
    "        p.FS.mkdirTree(full.slice(0, full.lastIndexOf('/')));",
    "        p.FS.writeFile(full, m.shims[rel]);",
    '      });',
    '    }',
    "    try { await p.loadPackagesFromImports(m.code + '\\n' + (m.shimImports || '')); } catch (err) {}",
    "    var files = p.toPy(m.files);",
    "    var res = p.globals.get('_wl_run')(m.code, m.fname || '', files, m.stdin || '', !!m.isTest);",
    '    files.destroy();',
    '    var out = JSON.parse(res);',
    "    postMessage({ type: 'done', ok: out.ok, files: out.files, error: out.error });",
    '  } catch (err) {',
    "    postMessage({ type: 'fatal', text: String((err && err.message) || err) });",
    '  }',
    '};'
  ].join('\n');

  /* ---------- Worker management ---------- */
  var worker = null;
  var current = null;   // runner currently executing
  var timer = null;

  function getWorker() {
    if (worker) return worker;
    var url = URL.createObjectURL(new Blob([WORKER_SRC], { type: 'text/javascript' }));
    worker = new Worker(url);
    worker.onmessage = function (e) { if (current) current.onMessage(e.data); };
    worker.onerror = function (e) {
      if (e && e.preventDefault) e.preventDefault();
      if (current) current.onMessage({ type: 'fatal', text: 'Python could not start. It is downloaded from cdn.jsdelivr.net on the first run, so check your internet connection and try again.' });
      killWorker();
    };
    return worker;
  }
  function killWorker() {
    if (worker) { try { worker.terminate(); } catch (e) {} }
    worker = null;
  }

  /* ---------- Syntax highlighting ---------- */
  var KW = new Set(('False None True and as assert async await break class continue def del elif else except finally for from ' +
    'global if import in is lambda nonlocal not or pass raise return try while with yield match case').split(' '));
  var BI = new Set(('print len range int float str bool list dict set tuple type isinstance enumerate zip sorted sum min max abs ' +
    'round open input map filter any all iter next super object repr format hasattr getattr setattr id reversed divmod ' +
    'ValueError TypeError KeyError IndexError Exception RuntimeError ZeroDivisionError FileNotFoundError EOFError ' +
    'NotImplementedError AttributeError StopIteration self cls').split(' '));
  var TOKEN = /(#[^\n]*)|((?:[rRbBuUfF]{1,2})?(?:"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'))|(\b\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|(@[A-Za-z_][\w.]*)|([A-Za-z_]\w*)/g;

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function highlight(code) {
    var out = '', last = 0, m, prevWord = '';
    TOKEN.lastIndex = 0;
    while ((m = TOKEN.exec(code))) {
      out += esc(code.slice(last, m.index));
      var t = m[0], cls = '';
      if (m[1]) cls = 'c';
      else if (m[2]) cls = 's';
      else if (m[3]) cls = 'n';
      else if (m[4]) cls = 'd';
      else if (KW.has(t)) cls = 'k';
      else if (prevWord === 'def' || prevWord === 'class') cls = 'f';
      else if (BI.has(t)) cls = 'b';
      out += cls ? '<span class="wl-t-' + cls + '">' + esc(t) + '</span>' : esc(t);
      if (m[5]) prevWord = t; else if (!m[1]) prevWord = '';
      last = TOKEN.lastIndex;
    }
    return out + esc(code.slice(last));
  }

  /* ---------- Helpers ---------- */
  function isRunnableLabel(label) {
    var l = (label || '').trim().toLowerCase();
    return l.indexOf('python') === 0 || l === 'hint' || l === 'starter hint';
  }
  function fileNameOf(label) {
    var m = (label || '').match(/\u00b7\s*([\w.\/-]+\.py)/);
    return m ? m[1] : '';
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
  function fmtSize(n) { return n < 1024 ? n + ' B' : (n / 1024).toFixed(1) + ' KB'; }
  function copyText(text, btn) {
    var done = function () { var o = btn.textContent; btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = o; }, 1500); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta); done();
    }
  }

  var runners = [];

  /* ---------- Runner ---------- */
  function Runner(block, index) {
    var labelEl = block.querySelector('.code-label');
    var label = labelEl ? labelEl.textContent : 'python';
    var pre = block.querySelector('pre');
    this.original = (pre ? pre.textContent : '').replace(/\s+$/, '');
    this.fname = fileNameOf(label);
    this.isTest = /^test_/.test(this.fname) && /import\s+pytest/.test(this.original);
    var title = findTitle(block) || this.fname || 'Python example';
    var id = 'wlrun-' + index;
    this.id = id;

    var root = document.createElement('div');
    root.className = 'wl-run';
    root.id = id;
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Runnable Python example: ' + title);
    var needsInput = block.hasAttribute('data-wl-stdin') || /\binput\s*\(/.test(this.original);
    var nInputs = (this.original.match(/\binput\s*\(/g) || []).length;
    this.defaultStdin = DEFAULT_INPUTS.slice(0, Math.max(1, nInputs)).join('\n');

    root.innerHTML =
      '<div class="wl-run-head">' +
        '<span class="wl-run-pill">Python</span>' +
        '<span class="wl-run-title">' + esc(title) + '</span>' +
        (this.fname && this.fname !== title ? '<span class="wl-run-fname">' + esc(this.fname) + '</span>' : '') +
        '<span class="wl-run-head-actions">' +
          '<button type="button" class="wl-run-icon" data-act="copy" aria-label="Copy code">Copy</button>' +
          '<button type="button" class="wl-run-icon" data-act="expand" aria-expanded="false">\u2922 Expand</button>' +
        '</span>' +
      '</div>' +
      '<div class="wl-run-editor">' +
        '<div class="wl-run-layer">' +
          '<div class="wl-run-gutter" aria-hidden="true"></div>' +
          '<div class="wl-run-code">' +
            '<pre class="wl-run-hl" aria-hidden="true"><code></code></pre>' +
            '<textarea class="wl-run-input" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" wrap="off" ' +
              'aria-label="Python code editor: ' + esc(title) + '" aria-describedby="' + id + '-kbd"></textarea>' +
          '</div>' +
        '</div>' +
      '</div>' +
      (needsInput ?
        '<div class="wl-run-stdin"><label for="' + id + '-stdin">Program input <span>(one line per <code>input()</code> call)</span></label>' +
        '<textarea id="' + id + '-stdin" rows="' + Math.max(2, nInputs) + '" spellcheck="false"></textarea></div>' : '') +
      '<div class="wl-run-samples" hidden></div>' +
      '<div class="wl-run-bar">' +
        '<button type="button" class="wl-run-btn" data-act="run"><span aria-hidden="true">\u25B7</span> Run</button>' +
        '<button type="button" class="wl-run-stop" data-act="stop" hidden>\u25A0 Stop</button>' +
        '<span class="wl-run-status" aria-live="polite"></span>' +
        '<button type="button" class="wl-run-reset" data-act="reset"><span aria-hidden="true">\u21BA</span> Reset</button>' +
      '</div>' +
      '<p class="wl-run-kbd" id="' + id + '-kbd"><kbd>Ctrl</kbd> + <kbd>Enter</kbd> runs the code. To leave the editor with the keyboard, press <kbd>Esc</kbd> and then <kbd>Tab</kbd>.</p>' +
      '<div class="wl-run-out" hidden>' +
        '<pre class="wl-run-stdout" role="log" aria-live="polite" aria-label="Program output"></pre>' +
        '<div class="wl-run-files"></div>' +
      '</div>';

    block.parentNode.replaceChild(root, block);
    this.root = root;
    this.ta = root.querySelector('.wl-run-input');
    this.hl = root.querySelector('.wl-run-hl code');
    this.gutter = root.querySelector('.wl-run-gutter');
    this.stdin = root.querySelector('.wl-run-stdin textarea');
    this.out = root.querySelector('.wl-run-out');
    this.stdout = root.querySelector('.wl-run-stdout');
    this.filesEl = root.querySelector('.wl-run-files');
    this.statusEl = root.querySelector('.wl-run-status');
    this.runBtn = root.querySelector('[data-act="run"]');
    this.stopBtn = root.querySelector('[data-act="stop"]');
    this.expandBtn = root.querySelector('[data-act="expand"]');
    this.escMode = false;
    this.ta.value = this.original;
    if (this.stdin) this.stdin.value = this.defaultStdin;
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
    var ta = this.ta;
    ta.focus();
    var ok = false;
    try { ok = document.execCommand && document.execCommand('insertText', false, text); } catch (e) { ok = false; }
    if (!ok) ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
    this.update();
  };

  Runner.prototype.bind = function () {
    var self = this, ta = this.ta;
    ta.addEventListener('input', function () { self.update(); });
    ta.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); self.run(); return; }
      if (e.key === 'Escape') {
        if (self.escMode && self.root.classList.contains('wl-run--full')) { self.toggleExpand(false); }
        self.escMode = true; return;
      }
      if (e.key === 'Tab') {
        if (self.escMode) { self.escMode = false; return; }
        e.preventDefault();
        if (e.shiftKey) self.dedent(); else self.insert('    ');
        return;
      }
      self.escMode = false;
      if (e.key === 'Enter' && !e.shiftKey && !e.altKey) {
        var v = ta.value, s = ta.selectionStart;
        var lineStart = v.lastIndexOf('\n', s - 1) + 1;
        var line = v.slice(lineStart, s);
        var indent = (line.match(/^[ \t]*/) || [''])[0];
        if (/:\s*(#.*)?$/.test(line)) indent += '    ';
        e.preventDefault();
        self.insert('\n' + indent);
      }
    });
    this.root.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-act]');
      if (!btn || !self.root.contains(btn)) return;
      var act = btn.getAttribute('data-act');
      if (act === 'run') self.run();
      else if (act === 'stop') self.stop('Stopped.');
      else if (act === 'reset') self.reset();
      else if (act === 'copy') copyText(self.ta.value, btn);
      else if (act === 'expand') self.toggleExpand();
    });
    this.root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && e.target !== ta && self.root.classList.contains('wl-run--full')) self.toggleExpand(false);
    });
  };

  Runner.prototype.dedent = function () {
    var ta = this.ta, v = ta.value, s = ta.selectionStart;
    var lineStart = v.lastIndexOf('\n', s - 1) + 1;
    var spaces = (v.slice(lineStart).match(/^ {1,4}/) || [''])[0].length;
    if (!spaces) return;
    ta.setSelectionRange(lineStart, lineStart + spaces);
    this.insert('');
    var ns = Math.max(lineStart, s - spaces);
    ta.setSelectionRange(ns, ns);
  };

  Runner.prototype.toggleExpand = function (force) {
    var on = typeof force === 'boolean' ? force : !this.root.classList.contains('wl-run--full');
    this.root.classList.toggle('wl-run--full', on);
    document.body.classList.toggle('wl-run-noscroll', on);
    this.expandBtn.setAttribute('aria-expanded', String(on));
    this.expandBtn.textContent = on ? '\u2921 Collapse' : '\u2922 Expand';
    if (on) this.ta.focus();
  };

  Runner.prototype.reset = function () {
    if (current === this) this.stop('');
    this.ta.value = this.original;
    if (this.stdin) this.stdin.value = this.defaultStdin;
    this.update();
    this.stdout.textContent = '';
    this.filesEl.innerHTML = '';
    this.out.hidden = true;
    this.setStatus('');
  };

  Runner.prototype.setStatus = function (text, kind) {
    this.statusEl.textContent = text;
    this.statusEl.className = 'wl-run-status' + (kind ? ' is-' + kind : '');
  };

  Runner.prototype.append = function (text, kind) {
    if (!text) return;
    this.gotOutput = true;
    if (kind) {
      var span = document.createElement('span');
      span.className = kind === 'log' ? 'wl-run-log' : 'wl-run-err';
      span.textContent = text;
      this.stdout.appendChild(span);
    } else {
      this.stdout.appendChild(document.createTextNode(text));
    }
  };

  /* Files this example can use: page modules + sample data it mentions. */
  Runner.prototype.collectFiles = function () {
    var files = {}, k;
    for (k in SAMPLE_FILES) files[k] = SAMPLE_FILES[k];
    runners.forEach(function (r) { if (r.fname) files[r.fname] = r.ta.value; });
    return files;
  };

  Runner.prototype.referencedSamples = function () {
    var texts = [this.ta.value];
    var mods = {};
    runners.forEach(function (r) { if (r.fname) mods[r.fname.replace(/\.py$/, '')] = r; });
    var re = /^\s*(?:from|import)\s+([A-Za-z_]\w*)/gm, m;
    while ((m = re.exec(this.ta.value))) if (mods[m[1]] && mods[m[1]] !== this) texts.push(mods[m[1]].ta.value);
    var all = texts.join('\n'), used = [];
    Object.keys(SAMPLE_FILES).forEach(function (p) {
      if (/\.py$/.test(p)) {
        var mod = p.replace(/\.py$/, '');
        if (new RegExp('(?:from|import)\\s+' + mod + '\\b').test(all) && !mods[mod]) used.push(p);
      } else if (all.indexOf(p) !== -1) used.push(p);
    });
    return used;
  };

  Runner.prototype.renderSamples = function () {
    var el = this.root.querySelector('.wl-run-samples');
    var used = this.referencedSamples();
    if (!used.length) { el.hidden = true; el.innerHTML = ''; return; }
    el.hidden = false;
    el.innerHTML = '<span class="wl-run-samples-label">Sample data ready:</span>' + used.map(function (p) {
      return '<details class="wl-run-file"><summary>' + esc(p) + '</summary><pre>' + esc(SAMPLE_FILES[p].replace(/^\ufeff/, '')) + '</pre></details>';
    }).join('');
  };

  Runner.prototype.run = function () {
    if (current && current !== this) {
      this.setStatus('Another example is running. Wait for it to finish or press Stop there.', 'warn');
      return;
    }
    if (current === this) return;
    var w;
    try { w = getWorker(); } catch (e) {
      this.out.hidden = false;
      this.stdout.textContent = '';
      this.append('This browser cannot run Python here (Web Workers are blocked).\n', 'error');
      return;
    }
    current = this;
    this.gotOutput = false;
    this.started = Date.now();
    this.out.hidden = false;
    this.stdout.textContent = '';
    this.filesEl.innerHTML = '';
    this.runBtn.disabled = true;
    this.stopBtn.hidden = false;
    this.root.classList.add('is-running');
    this.setStatus('Starting\u2026');
    var self = this;
    clearTimeout(timer);
    timer = setTimeout(function () { self.stop('Stopped after ' + RUN_TIMEOUT_MS / 1000 + ' seconds. Check for an endless loop.'); }, RUN_TIMEOUT_MS);
    var msg = {
      code: this.ta.value,
      fname: this.fname || (this.isTest ? 'test_example.py' : ''),
      files: this.collectFiles(),
      stdin: this.stdin ? this.stdin.value : '',
      isTest: this.isTest
    };
    loadShims(msg.code, msg.files, function (shims, shimImports, err) {
      if (current !== self) return;
      if (err) self.append(err + '\n', 'error');
      msg.shims = shims;
      msg.shimImports = shimImports;
      w.postMessage(msg);
    });
  };

  Runner.prototype.finish = function () {
    clearTimeout(timer);
    current = null;
    this.runBtn.disabled = false;
    this.stopBtn.hidden = true;
    this.root.classList.remove('is-running');
  };

  Runner.prototype.stop = function (msg) {
    killWorker();
    this.finish();
    if (msg) { this.append('\n' + msg + '\n', 'error'); this.setStatus(msg, 'warn'); }
  };

  Runner.prototype.onMessage = function (m) {
    if (m.type === 'status') {
      if (m.text === 'loading') this.setStatus('Loading Python\u2026 (the first run downloads it, later runs are instant)');
      else this.setStatus('Running\u2026');
    } else if (m.type === 'out') this.append(m.text, false);
    else if (m.type === 'err') this.append(m.text, 'log');
    else if (m.type === 'done') {
      var secs = ((Date.now() - this.started) / 1000).toFixed(2);
      this.finish();
      if (m.error) this.append((this.gotOutput ? '\n' : '') + m.error, 'error');
      this.renderFiles(m.files || []);
      if (!this.gotOutput && !(m.files || []).length) {
        var usedBy = this.usedBy();
        var note = document.createElement('span');
        note.className = 'wl-run-note';
        note.textContent = usedBy
          ? 'Finished. Nothing was printed: this file only defines code that ' + usedBy + ' imports. Run that example to see it in action.'
          : 'Finished. Nothing was printed.';
        this.stdout.appendChild(note);
      }
      if (m.ok) this.setStatus('Finished in ' + secs + ' s', 'ok');
      else this.setStatus('Finished with an error. Read the last line of the message, fix the code and run again.', 'error');
    } else if (m.type === 'fatal') {
      this.finish();
      killWorker();
      this.append(m.text + '\n', 'error');
      this.setStatus('Python could not run this example.', 'error');
    }
  };

  Runner.prototype.usedBy = function () {
    if (!this.fname) return '';
    var mod = this.fname.replace(/\.py$/, ''), self = this, names = [];
    var re = new RegExp('^\\s*(?:from|import)\\s+' + mod + '\\b', 'm');
    runners.forEach(function (r) { if (r !== self && re.test(r.ta.value)) names.push(r.fname || 'another example'); });
    return names.join(' and ');
  };

  Runner.prototype.renderFiles = function (files) {
    if (!files.length) { this.filesEl.innerHTML = ''; return; }
    this.filesEl.innerHTML = '<div class="wl-run-files-label">Files your code wrote</div>' + files.map(function (f) {
      return '<details class="wl-run-file"' + (f.image ? ' open' : '') + '><summary>' + esc(f.path) + ' <span>' + (f['new'] ? 'new' : 'updated') + ', ' + fmtSize(f.size) +
        '</span></summary>' + (f.image ? '<img class="wl-run-img" alt="' + esc(f.path) + '" src="' + f.image + '">' : '<pre>' + esc(f.preview || '(empty file)') + '</pre>') + '</details>';
    }).join('');
  };

  /* ---------- Init ---------- */
  function init() {
    var blocks = Array.prototype.slice.call(document.querySelectorAll('.code-block'));
    // Opt-in pages: when any block is marked data-wl-run, only marked blocks become runnable
    // (keeps PySpark, AWS SDK, etc. examples as static code).
    var optIn = document.querySelector('.code-block[data-wl-run]') !== null;
    blocks.forEach(function (b) {
      var l = b.querySelector('.code-label');
      if (!l || !b.querySelector('pre')) return;
      if (optIn ? !b.hasAttribute('data-wl-run') : !isRunnableLabel(l.textContent)) return;
      runners.push(new Runner(b, runners.length + 1));
    });
    runners.forEach(function (r) { r.renderSamples(); });
    document.body.classList.toggle('has-wl-run', runners.length > 0);
  }

  window.WLPyRunner = { HARNESS: HARNESS, SAMPLE_FILES: SAMPLE_FILES, highlight: highlight, runners: runners, WORKER_SRC: WORKER_SRC };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
