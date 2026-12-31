#!/usr/bin/env python3
"""WiseLight link checker.

Scans every published HTML page (root pages, curricula/, shared/ and any
legacy phase-* folders; never _archive/, docs/ or tools/) and resolves each
local href/src against the file system. Links into another page with a
#fragment are also checked for a matching id/name in the target page.
Skipped: http(s), mailto, data:, javascript:, protocol-relative, bare
#anchors and JS template links containing ${...}.

Usage: python3 tools/check_links.py [--json]
Exit code 1 when any link is broken.
"""
import os, re, sys, json
from urllib.parse import unquote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_TOP = {'_archive', 'docs', 'tools', 'review', 'Aon_United_UI_Design_System'}
ATTR = re.compile(r'''(?:href|src)\s*=\s*["']([^"']*)["']''')
IDS = re.compile(r'''\b(?:id|name)\s*=\s*["']([^"']+)["']''')
EXTERNAL = re.compile(r'^(?:[a-z][a-z0-9+.-]*:|//)', re.I)


def pages():
    for d, ds, fs in os.walk(ROOT):
        rel = os.path.relpath(d, ROOT)
        if rel != '.' and rel.split(os.sep)[0] in SKIP_TOP:
            ds[:] = []; continue
        for f in fs:
            if f.endswith('.html'): yield os.path.join(d, f)


_ids = {}
def ids_of(path):
    if path not in _ids:
        _ids[path] = set(IDS.findall(open(path, encoding='utf-8').read()))
    return _ids[path]


def check():
    broken, n = [], 0
    for p in pages():
        for u in ATTR.findall(open(p, encoding='utf-8').read()):
            if not u or u.startswith('#') or '${' in u or EXTERNAL.match(u): continue
            n += 1
            path, _, frag = u.partition('#')
            path = unquote(path.split('?')[0])
            tgt = os.path.normpath(os.path.join(os.path.dirname(p), path))
            if os.path.isdir(tgt): tgt = os.path.join(tgt, 'index.html')
            src = os.path.relpath(p, ROOT)
            if not tgt.startswith(ROOT + os.sep) or not os.path.exists(tgt):
                broken.append((src, u, 'missing target'))
            elif frag and tgt.endswith('.html') and frag not in ids_of(tgt):
                broken.append((src, u, 'missing anchor'))
    return n, broken


if __name__ == '__main__':
    n, broken = check()
    if '--json' in sys.argv:
        print(json.dumps({'checked': n, 'broken': broken}))
    else:
        print(f'Checked {n} local links; broken: {len(broken)}')
        for b in broken: print('  ', *b, sep=' | ')
    sys.exit(1 if broken else 0)
