#!/usr/bin/env python3
"""Build step-by-step recordings for the WiseLight visualizer (assets/js/wlviz.js).

For every lesson page given (default: all Cloud Data Engineer lessons) this
  * runs each complete Python example under tools/viz/py_tracer.py and records every line,
  * runs each SQL console statement by statement in SQLite and records each result,
  * writes day-NN.viz.js next to the page (window.WL_VIZ_DATA keyed by a hash of the code),
  * adds the two <script> tags to the page head (once).
A block is skipped when it cannot run on its own here (needs input, a missing library, a
cluster, more than MAX_TOTAL steps) or when it fails. Nothing else on the page is changed.

Usage: python3 tools/build_viz.py [--python /path/to/python] [phase-folder ...]
"""
import os, re, sys, json, glob, html, sqlite3, subprocess, tempfile, shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TRACK = os.path.join(ROOT, 'curricula', 'cloud-data-engineer')
TRACER = os.path.join(ROOT, 'tools', 'viz', 'py_tracer.py')
PY = sys.executable
argv = sys.argv[1:]
if '--python' in argv:
    i = argv.index('--python'); PY = argv[i + 1]; del argv[i:i + 2]
MAX_TOTAL, MIN_STEPS, MAX_SQL_ROWS, VIZ_V = 1500, 3, 8, 1
HEAD_TAGS = '<script src="{data}?v={v}"></script>\n<script src="../../../assets/js/wlviz.js?v={v}"></script>\n'
SEED = json.loads(re.search(r'window\.WL_SQL_SEED\s*=\s*(".*?");\s*$', open(os.path.join(ROOT, 'assets', 'data', 'sql-seed-phase02.js'), encoding='utf-8').read(), re.S | re.M).group(1))


def norm(t):
    return '\n'.join(l.rstrip() for l in t.replace('\r', '').split('\n')).strip('\n')


def wl_hash(t):
    h = 5381
    for ch in t.encode('utf-16-le').decode('utf-16-le'):
        for unit in ([ord(ch)] if ord(ch) < 0x10000 else [0xD800 + ((ord(ch) - 0x10000) >> 10), 0xDC00 + ((ord(ch) - 0x10000) & 0x3FF)]):
            h = ((h << 5) + h + unit) & 0xFFFFFFFF
    n = sum(1 if ord(c) < 0x10000 else 2 for c in t)
    digits = '0123456789abcdefghijklmnopqrstuvwxyz'; s = ''
    x = h
    while True:
        s = digits[x % 36] + s; x //= 36
        if x == 0: break
    return '%s_%d' % (s, n)


BLOCK = re.compile(r'<div class="code-block[^"]*"([^>]*)>(.*?)<pre[^>]*>(.*?)</pre>', re.S)


def blocks(page):
    for m in BLOCK.finditer(page):
        attrs, headpart, pre = m.group(1), m.group(2), m.group(3)
        if '<div class="code-block' in headpart: continue
        label = re.search(r'class="code-label">(.*?)</span>', headpart, re.S)
        label = html.unescape(re.sub(r'<[^>]+>', '', label.group(1))).strip().lower() if label else ''
        text = norm(html.unescape(re.sub(r'<[^>]+>', '', pre)))
        yield attrs, label, text


def trace_python(code, stdin_text):
    if re.search(r'\binput\s*\(', code) and not stdin_text: return None, 'needs input'
    tmp = tempfile.mkdtemp(prefix='wlviz_')
    try:
        open(os.path.join(tmp, 'code.py'), 'w', encoding='utf-8').write(code + '\n')
        cmd = [PY, TRACER, 'code.py', 'out.json']
        if stdin_text:
            open(os.path.join(tmp, 'stdin.txt'), 'w', encoding='utf-8').write(stdin_text); cmd.append('stdin.txt')
        env = dict(os.environ, MPLBACKEND='Agg', PYTHONHASHSEED='0', PYTHONDONTWRITEBYTECODE='1')
        try:
            subprocess.run(cmd, cwd=tmp, env=env, capture_output=True, timeout=25)
        except subprocess.TimeoutExpired:
            return None, 'timeout'
        out = os.path.join(tmp, 'out.json')
        if not os.path.exists(out): return None, 'tracer crashed'
        r = json.load(open(out, encoding='utf-8'))
        if not r.get('ok'): return None, r.get('why', 'failed')
        if r.get('error'): return None, 'program error: ' + r['error'][:80]
        if r['total'] > MAX_TOTAL: return None, 'too long (%d steps)' % r['total']
        if len(r['steps']) < MIN_STEPS: return None, 'too short'
        rec = {'lang': 'python', 'steps': r['steps']}
        if r['truncated']: rec['truncated'] = True
        return rec, None
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def split_sql(text):
    """Yield (first_line, last_line, statement) using SQLite's own statement boundary test."""
    lines = text.split('\n'); buf = []; start = None
    for i, line in enumerate(lines, 1):
        if not buf and (not line.strip() or line.strip().startswith('--')): continue
        if start is None: start = i
        buf.append(line)
        if sqlite3.complete_statement('\n'.join(buf)):
            yield start, i, '\n'.join(buf); buf = []; start = None
    if buf and '\n'.join(buf).strip(): yield start, len(lines), '\n'.join(buf)


def trace_sql(code, attrs):
    if 'data-wl-mode="uc"' in attrs: return None, 'unity catalog mode'
    db = sqlite3.connect(':memory:')
    try:
        if 'data-wl-db="empty"' not in attrs: db.executescript(SEED)
        setup = re.search(r'data-wl-setup="([^"]*)"', attrs)
        if setup: db.executescript(html.unescape(setup.group(1)))
        steps = []
        for first, last, stmt in split_sql(code):
            body = re.sub(r'--[^\n]*', '', stmt).strip().rstrip(';').strip()
            if not body: continue
            verb = body.split()[0].upper()
            cur = db.execute(stmt)
            st = {'l': first}
            if last != first: st['l2'] = last
            if cur.description:
                cols = [d[0] for d in cur.description]; rows = cur.fetchall()
                shown = [[(None if v is None else (round(v, 4) if isinstance(v, float) else v)) for v in r] for r in rows[:MAX_SQL_ROWS]]
                st['t'] = {'cols': cols, 'rows': shown, 'title': 'Result of this statement'}
                if len(rows) > MAX_SQL_ROWS: st['t']['more'] = len(rows) - MAX_SQL_ROWS
                st['n'] = 'This %s statement runs and returns %d row%s with %d column%s.' % (verb, len(rows), '' if len(rows) == 1 else 's', len(cols), '' if len(cols) == 1 else 's')
            elif verb in ('INSERT', 'UPDATE', 'DELETE', 'REPLACE'):
                done = {'INSERT': 'adds', 'UPDATE': 'changes', 'DELETE': 'removes', 'REPLACE': 'writes'}[verb]
                st['n'] = 'This %s statement runs and %s %d row%s.' % (verb, done, cur.rowcount, '' if cur.rowcount == 1 else 's')
            else:
                target = re.search(r'(?i)^\s*(create|drop|alter)\s+(?:temp(?:orary)?\s+)?(table|view|index|trigger)\s+(?:if\s+(?:not\s+)?exists\s+)?([\w."]+)', body)
                st['n'] = ('This statement runs: %s %s %s. It returns no rows.' % (target.group(1).upper(), target.group(2).lower(), target.group(3))) if target else 'This %s statement runs. It returns no rows.' % verb
            steps.append(st)
        if len(steps) < 2: return None, 'single statement'
        return {'lang': 'sql', 'steps': steps, 'outTitle': 'Messages'}, None
    except Exception as e:
        return None, 'sql error: %s' % str(e)[:80]
    finally:
        db.close()


def build(path, stats):
    page = open(path, encoding='utf-8').read(); data = {}
    phase1 = '/phase-01_Python/' in path.replace(os.sep, '/')
    for attrs, label, text in blocks(page):
        if not text or 'syntax' in label: continue
        key = wl_hash(text)
        if key in data: continue
        if 'data-wl-sql' in attrs:
            rec, why = trace_sql(text, attrs); kind = 'sql'
        elif 'data-wl-run' in attrs or label.startswith('solution · python') or (phase1 and label.startswith('python')):
            stdin = re.search(r'data-wl-stdin="([^"]*)"', attrs)
            rec, why = trace_python(text, html.unescape(stdin.group(1)).replace('\\n', '\n') if stdin else ''); kind = 'python'
        else:
            continue
        stats[kind + (' recorded' if rec else ' skipped')] = stats.get(kind + (' recorded' if rec else ' skipped'), 0) + 1
        if rec: data[key] = rec
        else: stats.setdefault('reasons', {}); stats['reasons'][why.split(':')[0]] = stats['reasons'].get(why.split(':')[0], 0) + 1
    name = os.path.basename(path)[:-5] + '.viz.js'; out = os.path.join(os.path.dirname(path), name)
    tags = HEAD_TAGS.format(data=name, v=VIZ_V)
    page_wo = re.sub(r'<script src="day-\d+\.viz\.js\?v=\d+"></script>\n<script src="\.\./\.\./\.\./assets/js/wlviz\.js\?v=\d+"></script>\n', '', page)
    if data:
        open(out, 'w', encoding='utf-8').write('/* Generated by tools/build_viz.py - do not edit by hand. */\nwindow.WL_VIZ_DATA = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/') + ';\n')
        page_new = page_wo.replace('</head>', tags + '</head>', 1); stats['pages with a visualizer'] = stats.get('pages with a visualizer', 0) + 1
    else:
        if os.path.exists(out): os.remove(out)
        page_new = page_wo
    if page_new != page: open(path, 'w', encoding='utf-8').write(page_new)
    return len(data)


if __name__ == '__main__':
    folders = argv or sorted(os.path.basename(p) for p in glob.glob(os.path.join(TRACK, 'phase-*')))
    stats = {}
    for folder in folders:
        n = 0
        for path in sorted(glob.glob(os.path.join(TRACK, os.path.basename(folder.rstrip('/')), 'day-*.html'))):
            n += build(path, stats)
        print('%-30s %3d recordings' % (os.path.basename(folder), n), flush=True)
    print(json.dumps(stats, indent=1))
