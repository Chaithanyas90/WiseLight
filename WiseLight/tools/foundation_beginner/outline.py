#!/usr/bin/env python3
"""Print what an author needs to write a beginner spec for one Common Foundation day.
Usage: python3 tools/foundation_beginner/outline.py 13 [14 ...]"""
import sys, os, re
from bs4 import BeautifulSoup
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIR = os.path.join(ROOT, 'shared/modules/full-stack/phase-01_Common_Foundation')

def words(el): return len(el.get_text(' ').split())

def learn_words(soup):
    total = 0
    for pid in ('objectives', 'theory', 'visual', 'checkpoint', 'code'):
        p = BeautifulSoup(str(soup.find(id=pid) or ''), 'html.parser')
        for x in p.select('svg, details, pre, .advanced'): x.decompose()
        total += words(p)
    return total

for d in map(int, sys.argv[1:]):
    s = BeautifulSoup(open(f'{DIR}/day-{d:02d}.html', encoding='utf-8').read(), 'html.parser')
    print(f'\n######## DAY {d}: {s.title.get_text()} | Learn tab words: {learn_words(s)} (must end up <= 2150)')
    print('OBJECTIVES:', ' | '.join(o.get_text(' ', strip=True) for o in s.select('#objectives .obj-item strong')))
    for i, sec in enumerate(s.select('#theory > .section-block')):
        h = sec.select_one('.section-heading')
        print(f'\n== SECTION {i}: {h.get_text(strip=True) if h else "?"}')
        for j, el in enumerate([c for c in sec.find_all(recursive=False) if c is not h]):
            print(f'  [{i}.{j}] <{el.name} {" ".join(el.get("class", []))}> ({words(el)}w) {el.get_text(" ", strip=True)}')
    print('\nQUIZ (never collapse anything these need):')
    for q in s.select('#quiz .quiz-q'):
        print('  -', q.select_one('.quiz-q-text').get_text(' ', strip=True), '=>', q.select_one('[data-correct=true]').get_text(' ', strip=True))
    print('PRACTICE:')
    for c in s.select('#practice .card'):
        t = c.select_one('.card-title'); sol = c.select_one('details pre')
        c2 = BeautifulSoup(str(c), 'html.parser')
        for x in c2.select('details'): x.decompose()
        print('  -', c2.get_text(' ', strip=True))
        if sol: print('    SOLUTION:', sol.get_text().replace('\n', ' ⏎ ')[:900])
