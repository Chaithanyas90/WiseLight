#!/usr/bin/env python3
"""Check Cloud Data Engineer lessons against the beginner load standard
(docs/Course_Authoring_Skills.md Section 11) and against a backup, so that
nothing is lost.

Usage: python3 tools/check_beginner_standard.py [phase-folder-name ...] [--backup DIR] [--quiet]
Default backup: _archive/v18_before_rollout/cloud-data-engineer
Exit code 1 when any lesson has a FAIL line. WARN lines do not fail.
"""
import os, re, sys, glob, json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TRACK = os.path.join(ROOT, 'curricula', 'cloud-data-engineer')
if '--track' in sys.argv:   # e.g. --track shared/modules/full-stack
    _i = sys.argv.index('--track'); TRACK = os.path.join(ROOT, sys.argv[_i + 1]); del sys.argv[_i:_i + 2]
args = [a for a in sys.argv[1:] if not a.startswith('--')]
BACKUP = os.path.join(ROOT, '_archive', 'v18_before_rollout', 'cloud-data-engineer')
if '--backup' in sys.argv:
    BACKUP = os.path.abspath(sys.argv[sys.argv.index('--backup') + 1]); args = [a for a in args if os.path.abspath(a) != BACKUP]
QUIET = '--quiet' in sys.argv
_fx = os.path.join(ROOT, 'tools', 'beginner_standard_code_fixes.json')
CODE_FIXES = json.load(open(_fx)) if os.path.exists(_fx) else {}
_qf = os.path.join(ROOT, 'tools', 'quiz_fixes.json')
QUIZ_FIXES = json.load(open(_qf)) if os.path.exists(_qf) else {}
PLACEHOLDERS = ['Step-by-step guide.', 'Common pitfall.', 'Anti-pattern.</', 'Deliverable 1', 'SELECT * FROM table LIMIT 10;', 'Walk through architecture decisions.']
LEARN_MAX = 2400   # prose words visible on the Learn tab (target 1,800-2,200; fail above 2,400)


def text(x): return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', x)).strip()


def strip_div_class(x, cls):
    """Remove <div class="...cls...">...</div> blocks, with nesting."""
    out, i = '', 0
    pat = re.compile(r'<div class="[^"]*\b%s\b[^"]*"' % cls)
    while True:
        m = pat.search(x, i)
        if not m: return out + x[i:]
        out += x[i:m.start()]; d = 0; k = len(x)
        for t in re.finditer(r'<div\b|</div>', x[m.start():]):
            d += 1 if t.group(0) == '<div' else -1
            if d == 0: k = m.start() + t.end(); break
        i = k


def pane(h, a, b):
    i = h.find('id="%s"' % a)
    if i < 0: return ''
    j = h.find('id="%s"' % b, i)
    return h[i:j if j > 0 else len(h)]


def check(path):
    fails, warns = [], []
    rel = os.path.relpath(path, TRACK); h = open(path, encoding='utf-8').read()
    day = int(re.search(r'day-(\d+)', rel).group(1))
    if 'class="wl-daybudget"' not in h: fails.append('no .wl-daybudget')
    if 'class="wl-before"' not in h: fails.append('no "Before you start" box (.wl-before)')
    elif not 2 <= len(re.findall(r'<li', strip_to(h, 'class="wl-before"'))) <= 4: fails.append('.wl-before needs 2-4 bullets')
    if day >= 2 and 'class="wl-recap"' not in h: fails.append('no .wl-recap line (days 2+)')
    # Learn tab size
    learn = pane(h, 'objectives', 'practice' if 'id="practice"' in h else 'miniproject')
    vis = re.sub(r'<svg.*?</svg>|<details.*?</details>|<pre.*?</pre>', '', learn, flags=re.S)
    vis = strip_div_class(vis, 'advanced')
    n = len(text(vis).split())
    if n > LEARN_MAX: fails.append('Learn tab has %d visible prose words (max %d): collapse optional depth in class="advanced" or merge repetition' % (n, LEARN_MAX))
    elif n > 2200: warns.append('Learn tab %d words (target <= 2,200)' % n)
    # Practice safety net
    prac = pane(h, 'practice' if 'id="practice"' in h else 'miniproject', 'quiz')
    hints, sols = prac.count('class="hint"'), prac.count('class="solution"')
    if hints < 3: fails.append('practice has %d hint blocks (need one per visible exercise, at least 3)' % hints)
    if sols < 2: fails.append('practice has %d solution blocks (need at least 2)' % sols)
    # quiz size
    q = len(re.findall(r'class="quiz-q"', h))
    if not 5 <= q <= 8: fails.append('%d quiz questions' % q)
    for ph in PLACEHOLDERS:
        if ph in h: fails.append('placeholder text: %r' % ph)
    if re.search(r'\[\[KEEP|```', text(h)): fails.append('generation artifact in visible text')
    # preservation against the backup
    bpath = os.path.join(BACKUP, rel)
    if os.path.exists(bpath):
        b = open(bpath, encoding='utf-8').read()
        placeholder_pre = 'SELECT * FROM table LIMIT 10;'
        for pre in re.findall(r'<pre[^>]*>(.*?)</pre>', b, flags=re.S):
            if rel.replace(os.sep, '/') in CODE_FIXES: break   # deliberate correction, see tools/beginner_standard_code_fixes.json
            if pre not in h and placeholder_pre not in pre: fails.append('code block removed or changed: %r' % text(pre)[:60]); break
        tb, th = len(re.findall(r'<table', b)), len(re.findall(r'<table', h))
        if th < tb: fails.append('tables: %d before, %d now' % (tb, th))
        if rel.replace(os.sep, '/') not in QUIZ_FIXES and pane(b, 'quiz', 'answers') != pane(h, 'quiz', 'answers'): fails.append('quiz pane differs from backup (quizzes must not change)')
        wb, wh = len(text(b).split()), len(text(h).split())
        if wh < wb * 0.93: fails.append('page lost %d%% of its words (%d -> %d): merge repetition, do not delete facts' % (round(100 - 100 * wh / wb), wb, wh))
    else:
        warns.append('no backup to compare')
    # structure
    if h.count('<div') != h.count('</div>'): fails.append('unbalanced <div> (%d open, %d close)' % (h.count('<div'), h.count('</div>')))
    if h.count('<details') != h.count('</details>'): fails.append('unbalanced <details>')
    return rel, fails, warns, n


def strip_to(h, marker):
    i = h.index(marker); d = 0
    s = h.rfind('<div', 0, i)
    for t in re.finditer(r'<div\b|</div>', h[s:]):
        d += 1 if t.group(0) == '<div' else -1
        if d == 0: return h[s:s + t.end()]
    return h[s:s + 2000]


folders = args or sorted(os.path.basename(p) for p in glob.glob(os.path.join(TRACK, 'phase-*')))
bad = total = 0
for folder in folders:
    for path in sorted(glob.glob(os.path.join(TRACK, os.path.basename(folder.rstrip('/')), 'day-*.html'))):
        rel, fails, warns, n = check(path); total += 1
        if fails: bad += 1
        if fails or (warns and not QUIET):
            print(rel)
            for f in fails: print('   FAIL', f)
            for w in warns: print('   warn', w)
print('%d lessons checked, %d failing' % (total, bad))
sys.exit(1 if bad else 0)
