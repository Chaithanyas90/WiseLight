#!/usr/bin/env python3
"""Apply the beginner standard (Course_Authoring_Skills.md Section 11) to the Common Foundation.

Reads the untouched pages from the backup, applies specs/day-NN.json and writes the live pages,
so it is safe to run again after editing a spec.  Usage: python3 tools/foundation_beginner/apply.py
"""
import os, re, sys, json
from bs4 import BeautifulSoup

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REL = 'shared/modules/full-stack/phase-01_Common_Foundation'
SRC = os.path.join(ROOT, '_archive', 'v19_before_fs_beginner', REL)
DST = os.path.join(ROOT, REL)
SPECS = os.path.join(ROOT, 'tools', 'foundation_beginner', 'specs')


# Factual slips found during the beginner review: (old, new)
TEXT_FIXES = {2: [("which you did in Day 1's toolkit setup", "shown in the note in the first section of today's Learn tab")]}


QUIZ_FIXES = json.load(open(os.path.join(ROOT, 'tools', 'quiz_fixes.json')))


def fix_quiz(page, day):
    """Apply a reviewed answer-key correction (Standard Requirement 3.7.2)."""
    fix = QUIZ_FIXES.get('phase-01_Common_Foundation/day-%02d.html' % day)
    if not fix: return page
    soup = BeautifulSoup(page, 'html.parser')
    q = soup.select('#quiz .quiz-q')[fix['question'] - 1]
    opts = {o.get_text()[0]: o for o in q.select('.quiz-opt')}
    if opts[fix['was']]['data-correct'] != 'true': sys.exit('day %d: quiz fix no longer matches' % day)
    opts[fix['was']]['data-correct'] = 'false'
    opts[fix['now']]['data-correct'] = 'true'
    label = soup.select('#answers .answer-item')[fix['question'] - 1].find(class_='answer-correct')
    label.string = '\u2705 ' + opts[fix['now']].get_text()
    return str(soup)


def frag(markup): return BeautifulSoup(markup, 'html.parser')
def el(markup): return frag(markup).find()


def make_hints_and_solution(card, why):
    for p in card.find_all('p'):
        s = p.find('strong')
        if s and s.get_text().strip() == 'Hint:':
            s.extract()
            box = el('<div class="hint"></div>'); p.wrap(box); del p['class']
    d = card.find('details', class_='wl-more')
    if d:
        d.find('summary').extract()
        d.name = 'div'; d['class'] = ['solution']
        if why: d.append(el('<p><strong>Why:</strong> %s</p>' % why))


def practice(soup, spec, day):
    pane = soup.find(id='practice') or soup.find(id='miniproject')
    cards = pane.find_all('div', class_='card')
    ex = {}
    for c in cards:
        t = c.find(class_='card-title')
        m = t and re.match(r'Exercise ([123])\b', t.get_text().strip())
        if m and int(m.group(1)) not in ex: ex[int(m.group(1))] = c
    if sorted(ex) != [1, 2, 3]: sys.exit('day %d: exercises found %s' % (day, sorted(ex)))
    for n, c in ex.items():
        make_hints_and_solution(c, spec['whys'][n - 1] if n <= 2 else None)
    if not ex[3].find(class_='hint'):
        ex[3].append(el('<div class="hint"><p>%s</p></div>' % spec['hint3']))
    for n in (1, 2):
        if not ex[n].find(class_='hint') or not ex[n].find(class_='solution'): sys.exit('day %d: exercise %d lacks hint or solution' % (day, n))
    heading = pane.find(class_='section-heading')
    ordered = [ex[n].extract() for n in (1, 2, 3)]
    rest = []
    for child in [c for c in pane.find_all(recursive=False) if c is not heading]:
        child.extract()
        if child.name == 'details':
            child.find('summary').extract(); rest += list(child.find_all(recursive=False))
        else: rest.append(child)
    for c in ordered: pane.append(c)
    if rest:
        more = el('<details class="wl-more"><summary>Want more practice?</summary></details>')
        for c in rest: more.append(c)
        pane.append(more)


def theory(soup, spec, day):
    sections = soup.select('#theory > .section-block')
    kids = []
    for s in sections:
        h = s.find(class_='section-heading', recursive=False)
        kids.append([c for c in s.find_all(recursive=False) if c is not h])
    for g in spec.get('collapse', []):
        ids = [tuple(map(int, x.split('.'))) for x in g['elements']]
        si = ids[0][0]; idx = [j for _, j in ids]
        if any(a != si for a, _ in ids) or idx != list(range(idx[0], idx[0] + len(idx))) or idx[0] == 0:
            sys.exit('day %d: bad collapse group %s' % (day, g['elements']))
        box = soup.new_tag('div'); box['class'] = ['advanced']; box['data-label'] = g['label']
        kids[si][idx[0]].insert_before(box)
        for j in idx: box.append(kids[si][j].extract())
    notes = {}
    for x in spec.get('plain', []):
        notes.setdefault(x['section'], []).append('<div class="callout info"><span class="callout-icon">🗣️</span><div><strong>In plain words:</strong> %s</div></div>' % x['text'])
    for x in spec.get('later', []):
        notes.setdefault(x['section'], []).append('<div class="wl-later"><strong>You will meet this later.</strong> %s</div>' % x['text'])
    for si, items in notes.items():
        h = sections[si].find(class_='section-heading', recursive=False)
        for m in reversed(items): h.insert_after(el(m))
    if spec.get('recap'):
        soup.find(id='theory').insert(0, el('<div class="wl-recap">%s</div>' % spec['recap']))


def apply(day):
    spec = json.load(open(os.path.join(SPECS, 'day-%02d.json' % day), encoding='utf-8'))
    soup = BeautifulSoup(open(os.path.join(SRC, 'day-%02d.html' % day), encoding='utf-8').read(), 'html.parser')
    quiz = str(soup.find(id='quiz'))
    items = []
    for b in spec['before']:
        if 'day' in b:
            if not 1 <= b['day'] < day: sys.exit('day %d: before-link to day %s is not earlier' % (day, b['day']))
            items.append('<li><a href="day-%02d.html">%s (Day %d)</a></li>' % (b['day'], b['text'].rstrip('.'), b['day']))
        elif b.get('page') == 'start-here':
            items.append('<li><a href="start-here.html">%s</a></li>' % b['text'])
        else:
            items.append('<li>%s</li>' % b['text'])
    if len(items) < 2: sys.exit('day %d: before box needs 2-4 bullets' % day)
    hook = soup.find(class_='wl-hook')
    budget = el('<div class="wl-daybudget"><strong>Today: about 2 hours</strong><span>Learn 45 min</span><span>Practice 45 min</span><span>Quick revision 10 min</span><span>Test yourself 15 min</span></div>')
    hook.insert_after(budget)
    budget.insert_after(el('<div class="wl-before"><div class="wl-before-title">Before you start</div><ul>%s</ul></div>' % ''.join(items)))
    for s in soup.select('.meta-bar .meta-item span'):
        if re.match(r'~\d+ hrs?', s.get_text()): s.string = '~2 hrs'
    theory(soup, spec, day)
    practice(soup, spec, day)
    a = soup.find(id='assignments')
    a.find(class_='section-heading').string = 'Optional stretch assignments'
    a.find('summary').string = 'Optional stretch assignments'
    h = soup.find(id='interview').find(class_='section-heading')
    h.insert_after(el('<div class="wl-later"><strong>Interview practice.</strong> Come back to these when you start applying for jobs.</div>'))
    out = str(soup)
    for old, new in TEXT_FIXES.get(day, []):
        if old not in out: sys.exit('day %d: text fix not found: %s' % (day, old))
        out = out.replace(old, new)
    if str(soup.find(id='quiz')) != quiz: sys.exit('day %d: quiz changed' % day)
    out = fix_quiz(out, day)
    for name, ver in (('app', 28), ('curricula', 25)):   # cache versions current at this release
        out = re.sub(r'%s\.js\?v=\d+' % name, '%s.js?v=%d' % (name, ver), out)
    open(os.path.join(DST, 'day-%02d.html' % day), 'w', encoding='utf-8').write(out)


if __name__ == '__main__':
    for d in range(1, 43): apply(d)
    print('42 lessons updated')
