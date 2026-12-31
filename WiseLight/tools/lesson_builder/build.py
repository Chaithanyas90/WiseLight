#!/usr/bin/env python3
"""Build lesson pages from their source files.

    content/<area>/<phase>/phase.yaml    phase facts: title, key, output folder, every day title
    content/<area>/<phase>/day-NN.yaml   one lesson

    python3 tools/lesson_builder/build.py content/full-stack/phase-00_DSA

Every JavaScript example, exercise solution and "Try next" change is run with Node.js at build time:
the output shown on the page is the real output, and a failing or wrong one stops the build.
Never edit the generated HTML by hand; edit the YAML and build again.
"""
import os, sys, re, json, html, subprocess, tempfile, glob
import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
V = {'main.css': 13, 'pyrunner.css': 4, 'webrunner.css': 1, 'curricula.js': 25, 'app.js': 28, 'webrunner.js': 2}


def esc(s): return html.escape(str(s), quote=False)
def att(s): return html.escape(str(s), quote=True)


def inl(s):
    """Plain text with `code` and **bold**; everything else is escaped."""
    out = []
    for i, part in enumerate(re.split(r'(`[^`]+`)', str(s).strip())):
        if i % 2: out.append('<code>%s</code>' % esc(part[1:-1]))
        else: out.append(re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', esc(part)))
    return ''.join(out)


def md(text):
    """Blocks separated by blank lines: paragraph, '- ' bullets, '1. ' steps, '| ' table,
    'TIP:'/'INFO:'/'WARN:' callouts, 'LATER:' note, ``` code (static)."""
    out = []
    for i, chunk in enumerate(re.split(r'^```', str(text), flags=re.M)):
        if i % 2:
            label, _, body = chunk.partition('\n')
            out.append(code_block(label.strip() or 'text', body.rstrip('\n'), syntax=True)); continue
        for b in re.split(r'\n\s*\n', chunk.strip()):
            b = b.strip()
            if not b: continue
            lines = b.split('\n')
            if b.startswith('- '):
                out.append('<ul class="wl-points">%s</ul>' % ''.join('<li>%s</li>' % inl(x) for x in re.split(r'^- ', b, flags=re.M)[1:]))
            elif re.match(r'1\. ', b):
                out.append('<ol class="wl-steps">%s</ol>' % ''.join('<li>%s</li>' % inl(x) for x in re.split(r'^\d+\. ', b, flags=re.M)[1:]))
            elif b.startswith('|'):
                cell = r' \| (?=(?:[^`]*`[^`]*`)*[^`]*$)'   # a | inside `code` is not a column break
                rows = [[c.strip() for c in re.split(cell, l.strip()[1:-1].strip())] for l in lines]
                out.append(table(rows))
            elif re.match(r'(TIP|INFO|WARN):', b):
                kind, _, body = b.partition(':')
                icon = {'TIP': '💡', 'INFO': 'ℹ️', 'WARN': '⚠️'}[kind]
                out.append('<div class="callout %s"><span class="callout-icon">%s</span><div>%s</div></div>' % (kind.lower(), icon, inl(body)))
            elif b.startswith('LATER:'):
                out.append('<div class="wl-later"><strong>You will meet this later.</strong> %s</div>' % inl(b[6:]))
            else:
                out.append('<p>%s</p>' % inl(' '.join(lines)))
    return '\n'.join(out)


def table(rows):
    head = ''.join('<th>%s</th>' % inl(c) for c in rows[0])
    body = ''.join('<tr>%s</tr>' % ''.join('<td>%s</td>' % inl(c) for c in r) for r in rows[1:])
    return '<div class="wl-table-wrap"><table class="cheat-table"><tr>%s</tr>%s</table></div>' % (head, body)


def code_block(label, code, syntax=False, attrs=''):
    return ('<div class="code-block%s"%s><div class="code-header"><span class="code-label">%s</span>'
            '<button class="code-copy">📋 Copy</button></div><pre>%s</pre></div>'
            % (' wl-syntax' if syntax else '', attrs, esc(label), esc(code)))


PRELUDE = ('const __in = %s; globalThis.prompt = () => __in.length ? __in.shift() : null;\n')


def run_js(code, where, stdin=None):
    with tempfile.TemporaryDirectory() as tmp:
        path = os.path.join(tmp, 'snippet.js')
        open(path, 'w', encoding='utf-8').write(PRELUDE % json.dumps((stdin or '').split('\n') if stdin else []) + code + '\n')
        r = subprocess.run(['node', path], capture_output=True, text=True, timeout=20, cwd=tmp)
    if r.returncode: sys.exit('BUILD FAILED %s: JavaScript error\n%s' % (where, r.stderr[-1500:]))
    return r.stdout.rstrip('\n')


def need(cond, msg):
    if not cond: sys.exit('BUILD FAILED ' + msg)


def validate(d, where):
    n = lambda k: len(d[k])
    need(n('objectives') == 4, where + ': exactly 4 objectives')
    need(4 <= n('sections') <= 6, where + ': 4-6 theory sections')
    need(1 <= n('before') <= 4, where + ': before box')
    need(d['day'] == 1 or d.get('recap'), where + ': recap needed from day 2')
    need(n('practice') == 3, where + ': exactly three visible exercises')
    need(all(x.get('hint') for x in d['practice']), where + ': every exercise needs a hint')
    need(all(x.get('solution') and x.get('why') for x in d['practice'][:2]), where + ': first two need solution and why')
    need(5 <= n('quiz') <= 8, where + ': 5-8 quiz questions')
    need(all(len(q['options']) == 4 and 0 <= q['answer'] < 4 for q in d['quiz']), where + ': quiz options')
    need(n('interview') == 3, where + ': 3 interview questions')
    need(8 <= n('flashcards') <= 12, where + ': 8-12 flashcards')


def diagram(d, day):
    nodes = d['nodes']; need(3 <= len(nodes) <= 4, 'diagram needs 3-4 nodes')
    gap, w = 40, (720 - 40 * (len(nodes) - 1)) / len(nodes)
    parts = []
    for i, n in enumerate(nodes):
        x = 20 + i * (w + gap); cx = x + w / 2
        parts.append('<g class="nd k-%s"><rect height="86" rx="12" width="%g" x="%g" y="20"></rect>'
                     '<circle class="badge" cx="%g" cy="36" r="10"></circle><text class="bn" dominant-baseline="central" text-anchor="middle" x="%g" y="36">%d</text>'
                     '<text class="lb" dominant-baseline="middle" text-anchor="middle" x="%g" y="60">%s</text>'
                     '<text class="sb" dominant-baseline="middle" text-anchor="middle" x="%g" y="86">%s</text></g>'
                     % (n['kind'], w, x, x + 16, x + 16, i + 1, cx, esc(n['label']), cx, esc(n['sub'])))
        if i < len(nodes) - 1:
            parts.append('<line class="ar" marker-end="url(#ah)" x1="%g" x2="%g" y1="63" y2="63"></line>' % (x + w + 4, x + w + gap - 6))
    k = 'dg%02d' % day
    return ('<figure class="wl-diagram"><svg aria-labelledby="%st %sd" role="img" viewBox="0 0 760 126" xmlns="http://www.w3.org/2000/svg">'
            '<title id="%st">%s</title><desc id="%sd">%s</desc><defs><marker id="ah" markerHeight="7" markerWidth="7" orient="auto-start-reverse" refX="8" refY="5" viewBox="0 0 10 10">'
            '<path class="ah" d="M0,0 L10,5 L0,10 z"></path></marker></defs>%s</svg><figcaption>%s</figcaption></figure>'
            % (k, k, k, esc(d['title']), k, esc(d['desc']), ''.join(parts), inl(d['caption'])))


def card(title, body): return '<div class="card mb-12"><div class="card-title">%s</div>%s</div>' % (inl(title), body)


def exercise(n, x, where):
    lang = x.get('solution_lang', 'javascript')
    out = run_js(x['solution'], '%s exercise %d' % (where, n), x.get('stdin')) if x.get('solution') and lang == 'javascript' else ''
    body = md(x['task'])
    if x.get('show_output', True) and out:
        body += '<p><strong>Expected output:</strong></p>' + code_block('output', out)
    body += '<div class="hint"><p>%s</p></div>' % inl(x['hint'])
    if x.get('why'):
        body += '<div class="solution">%s<p><strong>Why:</strong> %s</p></div>' % (code_block(lang + ' · solution', x['solution']), inl(x['why']))
    return card('Exercise %d: %s' % (n, x['title']), body)


def render(d, phase, root_up):
    day, days = d['day'], phase['days']
    where = '%s day %d' % (phase['folder'], day)
    validate(d, where)
    A = root_up + 'assets/'
    pane = lambda pid, inner: '<div class="tab-pane%s" id="%s">%s</div>\n' % (' active' if pid == 'objectives' else '', pid, inner)
    head = lambda t: '<div class="section-heading">%s</div>' % t

    before = ''.join('<li>%s</li>' % ('<a href="%s">%s</a>' % (att(b['href']), inl(b['text'])) if b.get('href') else inl(b['text'])) for b in d['before'])
    objectives = ('<div class="wl-hook"><div class="wl-hook-top"><span class="wl-hook-label">Why this matters</span><span class="wl-readtime">About 5 min</span></div>'
                  '<p class="wl-hook-text">%s</p><p class="wl-bigidea"><strong>Big idea:</strong> %s</p></div>'
                  '<div class="wl-daybudget"><strong>Today: about 2 hours</strong><span>Learn 45 min</span><span>Practice 45 min</span><span>Quick revision 10 min</span><span>Test yourself 15 min</span></div>'
                  '<div class="wl-before"><div class="wl-before-title">Before you start</div><ul>%s</ul></div>'
                  % (inl(d['hook']), inl(d['bigidea']), before)
                  + head('🎯 Objectives') + '<div class="obj-list">%s</div>' % ''.join(
                      '<div class="obj-item"><span class="obj-icon">%s</span><div class="obj-text"><strong>%s</strong>%s</div></div>' % (o['icon'], inl(o['title']), inl(o['why'])) for o in d['objectives']))

    theory = '<div class="wl-recap">%s</div>' % inl(d['recap']) if d.get('recap') else ''
    for s in d['sections']:
        theory += '<div class="section-block">%s%s%s</div>\n' % (
            head(esc(s['heading'])), md(s['body']),
            '<div class="advanced" data-label="%s">%s</div>' % (att(s['deeper']['label']), md(s['deeper']['body'])) if s.get('deeper') else '')
    theory += '<div class="section-block">%s<dl class="wl-terms">%s</dl></div>' % (head('📖 Key terms'), ''.join('<dt>%s</dt><dd>%s</dd>' % (esc(a), inl(b)) for a, b in d['terms']))

    visual = '<h2>See it</h2>' + diagram(d['diagram'], day)
    checkpoint = ('<div class="wl-check"><div class="wl-check-label">Pause and check</div><p class="wl-check-q">%s</p><p class="wl-check-hint">Say your answer out loud or jot it down, then reveal.</p>'
                  '<details><summary>Reveal answer</summary><p>%s</p></details></div>' % (inl(d['check']['q']), inl(d['check']['a'])))

    def example(i, e):
        out = run_js(e['code'], '%s example %d' % (where, i), e.get('stdin'))
        return ('<h3 class="mt-16">Example %d — %s</h3><div class="wl-why"><p><strong>Why it matters:</strong> %s</p><ol class="wl-steps">%s</ol></div>%s%s'
                % (i, inl(e['title']), inl(e['why']), ''.join('<li>%s</li>' % inl(x) for x in e['steps']), code_block('javascript', e['code']), code_block('output', out) if out else ''))
    ex = [example(i + 1, e) for i, e in enumerate(d['examples'])]
    code = head('💻 Code Examples') + ''.join(ex[:2])
    if ex[2:]: code += '<details class="wl-more"><summary>More examples (optional)</summary>%s</details>' % ''.join(ex[2:])
    t = d['tryit']
    run_js(t['code'], where + ' try-it', t.get('stdin'))
    for i, x in enumerate(t['next']):
        changed = t['code']
        for old, new in x.get('replace', []):
            need(old in changed, '%s try-next %d: text not found: %s' % (where, i + 1, old)); changed = changed.replace(old, new, 1)
        changed += '\n' + x.get('append', '')
        got = run_js(changed, '%s try-next %d' % (where, i + 1), t.get('stdin'))
        need(x['expect'] in got, '%s try-next %d: expected %r in output:\n%s' % (where, i + 1, x['expect'], got))
    attrs = ' data-wl-web="js"' + (' data-wl-stdin="%s"' % att(t['stdin']).replace('\n', '&#10;') if t.get('stdin') else '')
    code += ('<h3 class="mt-16">Try it in your browser — %s</h3><p>%s</p>%s<p><strong>Try next:</strong></p><ul class="wl-try-next">%s</ul>'
             % (inl(t['title']), inl(t['intro']), code_block('javascript · try_it.js', t['code'], attrs=attrs), ''.join('<li>%s</li>' % inl(x['do']) for x in t['next'])))

    practice = head('🏋 Practice') + ''.join(exercise(i + 1, x, where) for i, x in enumerate(d['practice']))
    if d.get('more'):
        practice += '<details class="wl-more"><summary>Want more practice?</summary>%s</details>' % ''.join(card(m['title'], md(m['task'])) for m in d['more'])
    assignments = head('Optional stretch assignments') + '<details class="wl-more"><summary>Optional stretch assignments</summary>%s</details>' % ''.join(
        card('A%d: %s' % (i + 1, a['title']), md(a['task'])) for i, a in enumerate(d['assignments']))

    L = 'ABCD'
    quiz = head('📊 Quiz — Day %d' % day) + '<div class="quiz-container" id="quizContainer">%s<div class="quiz-actions"><button class="btn btn-primary" id="quizSubmit">Submit</button><button class="btn btn-ghost" id="quizReset">Reset</button></div><div class="quiz-result" id="quizResult"></div></div>' % ''.join(
        '<div class="quiz-q"><div class="quiz-q-num">Q%d of %d</div><div class="quiz-q-text">%s</div><div class="quiz-options">%s</div></div>'
        % (i + 1, len(d['quiz']), inl(q['q']), ''.join('<div class="quiz-opt" data-correct="%s">%s) %s</div>' % ('true' if j == q['answer'] else 'false', L[j], inl(o)) for j, o in enumerate(q['options'])))
        for i, q in enumerate(d['quiz']))
    answers = head('✅ Answers') + ''.join(
        '<div class="answer-item"><div class="answer-q">Q%d: %s</div><div class="answer-correct">✅ %s) %s</div><div class="answer-explain">%s</div></div>'
        % (i + 1, inl(q['q']), L[q['answer']], inl(q['options'][q['answer']]), inl(q['explain'])) for i, q in enumerate(d['quiz']))
    interview = head('🎤 Interview Questions') + '<div class="wl-later"><strong>Interview practice.</strong> Come back to these when you start applying for jobs.</div>' + ''.join(
        '<div class="iq-item"><div class="iq-header"><span class="iq-badge %s">%s</span>%s<span class="iq-arrow">▶</span></div><div class="iq-body">%s</div></div>'
        % (q['level'].lower(), q['level'], inl(q['q']), inl(q['a'])) for q in d['interview'])
    mistakes = head('⚠️ Mistakes') + ''.join('<div class="card mb-12"><div style="display:flex;gap:10px"><span style="font-size:1.3rem">❌</span><div><div class="card-title">%s</div><p>%s</p></div></div></div>' % (inl(a), inl(b)) for a, b in d['mistakes'])
    summary = head('📌 Summary') + '<div class="card mb-16"><div class="card-title mb-12">Day %d Key Takeaways</div><ul>%s</ul></div>' % (day, ''.join('<li>%s</li>' % inl(x) for x in d['summary']))
    cheat = head('📄 Cheat Sheet') + table([['Syntax or idea', 'Description', 'Example']] + d['cheatsheet'])
    cards = head('🎠 Flashcards') + ('<div class="flashcard-area"><div class="flashcard-wrap"><div id="flashcardArea"></div></div><div class="fc-nav"><button class="btn btn-ghost btn-sm" id="fcPrev">◀ Prev</button><span class="fc-counter" id="fcCounter">1/%d</span><button class="btn btn-ghost btn-sm" id="fcNext">Next ▶</button></div>'
                                     '<div class="fc-actions"><button class="btn btn-ghost btn-sm btn-known" id="fcKnown">✅ Known</button><button class="btn btn-ghost btn-sm btn-review" id="fcReview">🔁 Review</button></div></div>' % len(d['flashcards']))

    titles = {i + 1: t for i, t in enumerate(t for m in phase['modules'] for t in m['days'])}
    authored = phase['authored']
    prev = ('index.html', '← Phase overview') if day == 1 else ('day-%02d.html' % (day - 1), '← Day %d — %s' % (day - 1, esc(titles[day - 1])))
    nxt = ('index.html', 'Phase overview →') if day >= authored else ('day-%02d.html' % (day + 1), 'Day %d — %s →' % (day + 1, esc(titles[day + 1])))
    title = 'Day %d — %s' % (day, d['title'])
    panes = [('objectives', objectives), ('theory', theory), ('visual', visual), ('checkpoint', checkpoint), ('code', code), ('practice', practice), ('assignments', assignments),
             ('quiz', quiz), ('answers', answers), ('interview', interview), ('mistakes', mistakes), ('summary', summary), ('cheatsheet', cheat), ('flashcards', cards)]
    if d.get('resources'):   # last day of a phase only
        panes.append(('resources', head('🔗 Resources for this phase') + ''.join(
            '<div class="card mb-12"><div class="card-title"><a href="%s" target="_blank" rel="noopener">%s</a></div><p>%s</p></div>' % (att(u), inl(t), inl(n))
            for t, u, n in d['resources'])))
    css = ''.join('<link href="%scss/%s?v=%d" rel="stylesheet"/>\n' % (A, f, V[f]) for f in ('main.css', 'pyrunner.css', 'webrunner.css'))
    fc = json.dumps([{'q': q, 'a': a} for q, a in d['flashcards']], ensure_ascii=False).replace('</', '<\\/')
    return (
        '<!DOCTYPE html>\n<html data-theme="light" lang="en">\n<head>\n<meta charset="utf-8"/>\n<meta content="width=device-width, initial-scale=1.0" name="viewport"/>\n'
        '<title>%s</title>\n%s</head>\n<body>\n<div class="sidebar" id="sidebar"></div>\n<main class="main-content">\n' % (esc(title), css)
        + '<div class="topbar"><div class="breadcrumb"><a href="%sindex.html">🏠</a><span class="sep">›</span><a href="index.html">%s</a><span class="sep">›</span><span class="current">Day %d</span></div><div class="topbar-right"><button class="btn btn-primary btn-sm" data-day="day-%02d" data-phase="%s" id="markCompleteBtn">✓ Mark Complete</button><button class="theme-toggle" id="themeToggle">Theme</button></div></div>\n' % (root_up, esc(phase['title']), day, day, phase['key'])
        + '<div class="page">\n<div class="meta-bar"><div class="meta-item">📅 <span>Day %d of %d</span></div><div class="meta-item">🧩 <span>%s</span></div><div class="meta-item">⏱️ <span>~2 hrs</span></div><div class="meta-item">📝 <span>%d-question quiz</span></div></div>\n' % (day, days, esc(d['module']), len(d['quiz']))
        + '<h1 style="font-size:1.4rem;font-weight:800;margin-bottom:6px">%s</h1>\n<p class="text-sm" style="color:var(--text-secondary);margin-bottom:0">%s</p>\n' % (esc(title), inl(d['subtitle']))
        + '<div class="section-tabs"><button class="tab-btn active" data-tab="objectives">🎯 Objectives</button></div>\n'
        + ''.join(pane(a, b) for a, b in panes)
        + '<div class="day-nav"><a class="btn btn-ghost prev-btn" href="%s">%s</a><a class="btn btn-primary next-btn" href="%s">%s</a></div></div></main>\n' % (prev + nxt)
        + '<script>window.FLASHCARD_DATA = %s;</script>\n' % fc
        + ''.join('<script src="%sjs/%s?v=%d"></script>\n' % (A, f, V[f]) for f in ('curricula.js', 'app.js', 'webrunner.js'))
        + '<script>window.CDE_ACTIVE_PAGE = %s;</script>\n</body>\n</html>\n' % json.dumps(phase['key']))


def overview(phase, root_up):
    A = root_up + 'assets/'
    n, blocks = 0, ''
    for m in phase['modules']:
        items = ''
        for t in m['days']:
            n += 1
            items += ('<li><a href="day-%02d.html">Day %d — %s</a></li>' % (n, n, inl(t)) if n <= phase['authored']
                      else '<li><span class="text-muted">Day %d — %s (not yet released)</span></li>' % (n, inl(t)))
        blocks += card(m['name'], '<ul style="list-style:none;padding-left:0;line-height:1.9">%s</ul>' % items)
    need(n == phase['days'], 'phase.yaml lists %d days, expected %d' % (n, phase['days']))
    lst = lambda xs: '<ul style="padding-left:1.2em">%s</ul>' % ''.join('<li>%s</li>' % inl(x) for x in xs)
    start = '<a href="day-01.html" class="btn btn-primary">▶️ Start Day 1</a>' if phase['authored'] else ''
    return ('<!DOCTYPE html>\n<html lang="en" data-theme="light">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n'
            '<title>%s</title>\n<link rel="stylesheet" href="%scss/main.css?v=%d">\n</head>\n<body>\n<div class="sidebar" id="sidebar"></div>\n<main class="main-content">\n'
            % (esc(phase['title']), A, V['main.css'])
            + '<div class="topbar"><div class="breadcrumb"><a href="%sindex.html">🏠 Dashboard</a><span class="sep">›</span><span class="current">%s</span></div><div class="topbar-right"><button class="theme-toggle" id="themeToggle">Theme</button></div></div>\n' % (root_up, esc(phase['title']))
            + '<div class="page"><div class="hero"><div class="hero-title">%s</div><div class="hero-sub">%s</div><div class="meta-bar mt-16"><div class="meta-item">📅 <span>%d days</span></div><div class="meta-item">⏱️ <span>~2 hrs/day</span></div><div class="meta-item">🎯 <span>Beginner, optional</span></div><div class="meta-item">📘 <span>%d of %d days released</span></div></div><div class="hero-actions">%s</div></div>\n'
            % (esc(phase['title']), inl(phase['summary']), phase['days'], phase['authored'], phase['days'], start)
            + '<div class="grid-2 mb-24">%s%s</div>\n' % (card('What you will be able to do', lst(phase['outcomes'])), card('What you need first', lst(phase['prerequisites'])))
            + blocks + '</div></main>\n'
            + ''.join('<script src="%sjs/%s?v=%d"></script>\n' % (A, f, V[f]) for f in ('curricula.js', 'app.js'))
            + '<script>window.CDE_ACTIVE_PAGE = %s;</script>\n</body>\n</html>\n' % json.dumps(phase['key']))


def main(src):
    phase = yaml.safe_load(open(os.path.join(src, 'phase.yaml'), encoding='utf-8'))
    out = os.path.join(ROOT, phase['output'], phase['folder'])
    os.makedirs(out, exist_ok=True)
    root_up = os.path.relpath(ROOT, out) + '/'
    files = sorted(glob.glob(os.path.join(src, 'day-*.yaml')))
    phase['authored'] = len(files)
    need([os.path.basename(f) for f in files] == ['day-%02d.yaml' % i for i in range(1, len(files) + 1)], 'day files must be consecutive from day-01')
    for f in files:
        d = yaml.safe_load(open(f, encoding='utf-8'))
        page = render(d, phase, root_up)
        open(os.path.join(out, 'day-%02d.html' % d['day']), 'w', encoding='utf-8').write(page)
        print('built day-%02d.html' % d['day'])
    open(os.path.join(out, 'index.html'), 'w', encoding='utf-8').write(overview(phase, root_up))
    print('built index.html (%d of %d days)' % (len(files), phase['days']))


if __name__ == '__main__':
    main(os.path.abspath(sys.argv[1]))
