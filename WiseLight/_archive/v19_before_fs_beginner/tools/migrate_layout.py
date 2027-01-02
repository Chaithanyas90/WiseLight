#!/usr/bin/env python3
"""WiseLight one-off layout migration (Dec 2026).

Moves the flat site into the multi-track layout:
  phase-XX_*/                      -> curricula/cloud-data-engineer/phase-XX_*/
  assets/js/sql-seed-phase02.js    -> assets/data/sql-seed-phase02.js
  *.md docs, review/, design system -> docs/...
and rewrites relative links in the moved lesson pages (they are now two
folders deeper) plus every reference to the moved seed file.

Links between phases (../phase-YY_*/...) are siblings and stay unchanged.
Runners find their own assets from document.currentScript, so they need no
change. app.js / curricula.js / build_search_index.py are updated separately.

Usage:
  python3 tools/migrate_layout.py            # dry run: print plan and counts
  python3 tools/migrate_layout.py --apply    # perform moves and rewrites
Take a snapshot into _archive/ before running with --apply.
"""
import os, re, sys, shutil, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TRACK = 'curricula/cloud-data-engineer'
SEED_OLD, SEED_NEW = 'assets/js/sql-seed-phase02.js', 'assets/data/sql-seed-phase02.js'

MOVES = [(SEED_OLD, SEED_NEW),
         ('Course_Authoring_Skills.md', 'docs/Course_Authoring_Skills.md'),
         ('New_Requirements.md', 'docs/New_Requirements.md'),
         ('Authoring_Backlog.md', 'docs/Authoring_Backlog.md'),
         ('V16_Handoff.md', 'docs/handoffs/V16_Handoff.md'),
         ('review', 'docs/reviews'),
         ('Aon_United_UI_Design_System', 'docs/design-system')]
NEW_DIRS = ['curricula/full-stack-developer', 'curricula/cybersecurity', 'shared/modules']

# Attribute links from a lesson page to the site root (assets or a root page).
LESSON_UP = re.compile(r'''((?:href|src)\s*=\s*["'])\.\./(assets/|index\.html|roadmap\.html|curricula\.html|playground\.html)''')
SEED_REF = re.compile(re.escape(SEED_OLD))


def phase_dirs():
    return sorted(d for d in os.listdir(ROOT) if re.match(r'phase-\d+_', d) and os.path.isdir(os.path.join(ROOT, d)))


def plan():
    moves = [(d, f'{TRACK}/{d}') for d in phase_dirs()] + [m for m in MOVES if os.path.exists(os.path.join(ROOT, m[0]))]
    edits = {}  # path relative to ROOT *before* the move -> (new text, counts)
    for d in phase_dirs():
        for f in glob.glob(os.path.join(ROOT, d, '**', '*.html'), recursive=True):
            s = open(f, encoding='utf-8').read()
            t, n_up = LESSON_UP.subn(lambda m: m.group(1) + '../../../' + m.group(2), s)
            t, n_seed = SEED_REF.subn(SEED_NEW, t)
            if t != s: edits[os.path.relpath(f, ROOT)] = (t, n_up, n_seed)
    for f in glob.glob(os.path.join(ROOT, '*.html')):
        s = open(f, encoding='utf-8').read()
        t, n_seed = SEED_REF.subn(SEED_NEW, s)
        if t != s: edits[os.path.relpath(f, ROOT)] = (t, 0, n_seed)
    return moves, edits


def main(apply):
    moves, edits = plan()
    print('Moves:')
    for a, b in moves: print(f'  {a} -> {b}')
    print('New folders:', ', '.join(NEW_DIRS))
    print(f'Files to rewrite: {len(edits)}; root links +../../: {sum(e[1] for e in edits.values())}; seed refs: {sum(e[2] for e in edits.values())}')
    if not apply:
        print('Dry run only. Re-run with --apply.'); return
    for rel, (t, _, _) in edits.items():  # rewrite in place first, then move
        with open(os.path.join(ROOT, rel), 'w', encoding='utf-8') as fh: fh.write(t)
    for a, b in moves:
        os.makedirs(os.path.dirname(os.path.join(ROOT, b)), exist_ok=True)
        shutil.move(os.path.join(ROOT, a), os.path.join(ROOT, b))
    for d in NEW_DIRS: os.makedirs(os.path.join(ROOT, d), exist_ok=True)
    print('Applied.')


if __name__ == '__main__':
    main('--apply' in sys.argv)
