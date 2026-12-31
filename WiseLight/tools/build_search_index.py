"""Build WiseLight's global search index (assets/js/search-index.js).

Re-run after adding or editing lesson pages:
    python tools/build_search_index.py            (from the WiseLight folder)
then bump SEARCH_INDEX_V in assets/js/app.js (and the app.js ?v= on pages) so browsers fetch the new index.

Indexes every authored day page (curricula/**/phase-*/day-*.html and shared/modules/**/phase-*/day-*.html): the page title and subtitle,
each lesson section (Concepts, Worked Code, ...) and each h2/h3/h4 heading, with a
short snippet and a list of distinct keywords. Heading anchors use the same slug
rule as assets/js/app.js (assignHeadingIds) so results deep-link to the heading.
"""
import json, os, re, sys, glob, datetime
from bs4 import BeautifulSoup

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'js', 'search-index.js')

SECTION_LABELS = {
    'objectives': 'Objectives', 'theory': 'Concepts', 'visual': 'Visuals', 'checkpoint': 'Pause and check',
    'code': 'Worked Code', 'practice': 'Exercises', 'miniproject': 'Mini Project', 'assignments': 'Assignments',
    'mistakes': 'Common Pitfalls', 'quiz': 'Quiz', 'answers': 'Answer Key', 'interview': 'Interview Questions',
    'summary': 'Key Takeaways', 'cheatsheet': 'Cheat Sheet', 'flashcards': 'Flashcards', 'resources': 'Resources',
}
# Sections whose keywords are indexed (quiz/answers are skipped so searches don't spoil answers).
KEYWORD_SECTIONS = {'objectives', 'theory', 'visual', 'checkpoint', 'code', 'practice', 'miniproject',
                    'assignments', 'mistakes', 'summary', 'cheatsheet', 'interview', 'resources'}
STOP = set(('the and for with that this from your you are was were will can not but all any its into out how what when '
            'why who use used using each per has have had our their them then than there these those also more most '
            'one two three very just like only such over under about after before between while where which would '
            'should could does did done get got make made may might must need via yes off own same some other '
            'step steps day days example examples note see below above here they his her she him').split())
MAX_WORDS = 60


def slug(text):
    s = re.sub(r'[^a-z0-9]+', '-', text.lower()).strip('-')[:60].strip('-')
    return s or 'section'


def clean(text):
    return re.sub(r'\s+', ' ', text).strip()


def keywords(text, seen=None):
    seen = set() if seen is None else seen
    out = []
    for w in re.findall(r'[a-z][a-z0-9_+#]*', text.lower()):
        w = w.strip('_')
        if len(w) < 3 or w in STOP or w in seen:
            continue
        seen.add(w)
        out.append(w)
        if len(out) >= MAX_WORDS:
            break
    return ' '.join(out)


def index_page(path):
    soup = BeautifulSoup(open(path, encoding='utf-8').read(), 'html.parser')
    page = soup.select_one('.page')
    if page is None:
        return None
    h1 = page.find('h1')
    title = clean(h1.get_text(' ')) if h1 else clean(soup.title.get_text() if soup.title else os.path.basename(path))
    sub = ''
    if h1:
        nxt = h1.find_next_sibling('p')
        if nxt:
            sub = clean(nxt.get_text(' '))[:200]
    entries = []
    # Heading anchors: same order and rule as app.js assignHeadingIds().
    used = {}
    anchors = {}
    for h in page.select('h2, h3, h4'):
        if h.get('id'):
            anchors[id(h)] = h['id']
            continue
        base = 'h-' + slug(h.get_text())
        n = used.get(base, 0) + 1
        used[base] = n
        anchors[id(h)] = base if n == 1 else '%s-%d' % (base, n)
    for t in page.select('script, style, .section-tabs, .code-header, .code-copy, button'):
        t.decompose()
    page_seen = set()   # each keyword is kept once per page, on the first section that uses it
    for pane in page.select('.tab-pane[id]'):
        pid = pane['id']
        if pid == 'answers':   # never surface answer-key text in search
            continue
        label = SECTION_LABELS.get(pid, pid.title())
        text = clean(pane.get_text(' '))
        if not text:
            continue
        entries.append(['s', 'sec-' + pid, label, text[:120], label,
                        keywords(text, page_seen) if pid in KEYWORD_SECTIONS else ''])
        for h in pane.select('h2, h3, h4'):
            ht = clean(h.get_text(' '))
            if not ht or len(ht) > 120:
                continue
            snip = []
            for sib in h.next_siblings:
                if getattr(sib, 'name', None) in ('h2', 'h3', 'h4'):
                    break
                snip.append(sib.get_text(' ') if hasattr(sib, 'get_text') else str(sib))
                if sum(len(x) for x in snip) > 400:
                    break
            stext = clean(' '.join(snip))
            entries.append(['h', anchors[id(h)], ht, stext[:120], label, ''])
    rel = os.path.relpath(path, ROOT).replace(os.sep, '/')
    folder, name = rel.rsplit('/', 1)  # folder = path from site root, e.g. curricula/cloud-data-engineer/phase-01_Python
    return {'f': folder, 'n': name, 't': title, 's': sub, 'e': entries}


def main():
    pages = []
    found = (glob.glob(os.path.join(ROOT, 'curricula', '**', 'phase-*', 'day-*.html'), recursive=True)
             + glob.glob(os.path.join(ROOT, 'shared', 'modules', '**', 'phase-*', 'day-*.html'), recursive=True))
    for path in sorted(found):
        p = index_page(path)
        if p:
            pages.append(p)
    data = {'built': datetime.date.today().isoformat(), 'pages': pages}
    body = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    with open(OUT, 'w', encoding='utf-8') as fh:
        fh.write('/* Generated by tools/build_search_index.py - do not edit by hand. */\n')
        fh.write('window.WL_SEARCH_INDEX = ' + body + ';\n')
    n = sum(len(p['e']) for p in pages)
    print('Indexed %d pages, %d entries -> %s (%.0f KB)' % (len(pages), n, OUT, os.path.getsize(OUT) / 1024))
    return pages


if __name__ == '__main__':
    main()
