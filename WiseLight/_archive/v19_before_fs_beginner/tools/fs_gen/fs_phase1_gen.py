"""WiseLight - Full Stack Phase 1 (Common Foundation) lesson generator and renderer.

Load in a Databricks Python session with:  exec(open(<this file>).read())
Then:  run_days(range(2, 43))   # LLM -> JSON parts saved in GEN (resumable)
       render_days(range(1, 43)) # JSON -> day-NN.html

Rules: lessons follow docs/Course_Authoring_Skills.md. Network examples use ONLY open public APIs
(JSONPlaceholder, Open-Meteo). Never use a WiseLight API host anywhere.
"""
import os, re, json, html as _H, time, textwrap, concurrent.futures as cf, requests

R = '/Workspace/Users/chaithanya.s@aon.com/Shared/POC/WiseLight'
D = R + '/shared/modules/full-stack/phase-01_Common_Foundation'
GEN = R + '/_archive/pre_fullstack_2026-12-28/gen'
V7 = R + '/Requirement_Markdown_Files/Full Stack Program v7.md'
ENDPOINT = 'databricks-claude-sonnet-5-5'
PHASE_KEY = 'fs-p01-foundation'
HTML_DAYS = {3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 20, 21, 22, 27}
MODE = {d: ('ts' if d >= 32 else 'html' if d in HTML_DAYS else 'js') for d in range(1, 43)}
os.makedirs(GEN, exist_ok=True)

# ---------------------------------------------------------------- metadata
def load_meta():
    v7 = open(V7).read()
    s = v7.find('# PHASE 1'); e = v7.find('\n# PHASE 2', s)
    p1 = v7[s:e if e > 0 else s + 19100]
    rows = {}
    for line in p1.split('\n'):
        m = re.match(r'\|\s*(\d+)\s*\|(.*)\|(.*)\|(.*)\|\s*$', line)
        if m: rows[int(m[1])] = {'topics': m[2].strip(), 'lab': m[3].strip(), 'viz': m[4].strip()}
    mods = [(c, n, int(a), int(b)) for c, n, a, b in re.findall(r'## Module (1\.\d) \u2013 (.+?) \(Days (\d+)\u2013(\d+)\)', p1)]
    ix = open(D + '/index.html').read()
    titles = {int(n): (t, s2) for n, t, s2 in re.findall(r'id="d(\d+)"><div class="day-num">Day \d+</div><div class="day-info"><div class="day-title">(.*?)</div><div class="day-sub">(.*?)</div>', ix)}
    return rows, mods, titles

V7ROWS, MODS, TITLES = load_meta()
MOD = {d: (c, n) for c, n, a, b in MODS for d in range(a, b + 1)}
MOD_LAST = {b: (c, n, a, b) for c, n, a, b in MODS}

# ---------------------------------------------------------------- prompts
APIS = '''OPEN PUBLIC APIS (the ONLY network services you may use; never invent a host, never use example.com or any WiseLight API):
1) JSONPlaceholder https://jsonplaceholder.typicode.com  (fake REST API, fixed data, CORS allowed)
   GET /users -> 10 users; GET /users/{id} (1-10). User fields: id, name, username, email, address.city, company.name.
   Users: 1 Leanne Graham (Bret, Sincere@april.biz, Gwenborough); 2 Ervin Howell (Antonette, Shanna@melissa.tv, Wisokyburgh);
   3 Clementine Bauch (Samantha, McKenziehaven); 4 Patricia Lebsack (Karianne, South Elvis); 5 Chelsey Dietrich (Kamren, Roscoeview);
   6 Mrs. Dennis Schulist (South Christy); 7 Kurtis Weissnat (Howemouth); 8 Nicholas Runolfsdottir V (Aliyaview);
   9 Glenna Reichert (Bartholomebury); 10 Clementina DuBuque (Lebsackbury).
   GET /posts -> 100 posts (fields userId, id, title, body), 10 per user, ?userId=1 filters. Post 1 title: "sunt aut facere repellat provident occaecati excepturi optio reprehenderit".
   GET /todos -> 200 todos (userId, id, title, completed), 20 per user. Todo 1: title "delectus aut autem", completed false.
   GET /comments -> 500, 5 per post (?postId=1).
   POST /posts (JSON body) -> status 201, echoes the body plus id 101. PUT /posts/1 -> 200 echo with id 1. DELETE /posts/1 -> 200 {}.
   Unknown id (e.g. /users/99) -> 404 with body {}.
   Only assert these facts in expected outputs. Never assert other titles, bodies or completed counts.
2) Open-Meteo (weather, no key, CORS allowed)
   Forecast: https://api.open-meteo.com/v1/forecast?latitude=51.51&longitude=-0.13&current=temperature_2m,wind_speed_10m
     -> { latitude, longitude, current_units: { temperature_2m: "\u00b0C", wind_speed_10m: "km/h" }, current: { time, temperature_2m: <number>, wind_speed_10m: <number> } }
   Geocoding: https://geocoding-api.open-meteo.com/v1/search?name=London&count=1 -> { results: [ { name, latitude, longitude, country } ] }
   Bad input (latitude=999) -> status 400 with { error: true, reason: "..." }.
   Weather values change: NEVER put a temperature or wind number in an expected output; expect labels, units or types instead.
Requests need an internet connection; say so once when a try-it uses the network.'''

RUNNER = {
 'js': '''TRY-IT RUNNER: JavaScript console in a browser Web Worker. console.log/info/warn/error/table output is shown; tests compare printed text.
Top-level await works. There is NO DOM (no document, no window elements). prompt() returns answers taken from tryit.stdin, in order.
Timers work. Runs stop after 8 seconds. Several files: put lines like "// file: main.js" then "// file: math.js"; the first file runs;
import/export only between those local files ("./math.js"). No npm packages, no Node.js APIs (require, fs, process).''',
 'html': '''TRY-IT RUNNER: live preview in a sandboxed iframe with panes "html" (body markup or a full page), optional "css" and optional "js".
console.log output from the JS pane is shown under the preview and is what tests compare, so the JS pane MUST log the key facts as plain
lines (for example element counts, textContent, getComputedStyle values, form validity). Tests run with no user: anything in an "expect"
must be logged when the page loads (you may call element.click() or dispatch events in code to simulate a user). For days before JavaScript
is taught, present the JS pane as a small checker script the learner does not need to understand yet. External CSS from a CDN is allowed
(Bootstrap 5.3.3: https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css) but logged checks must NOT depend on the CDN
file loading (log class names, counts, attributes, or your own CSS rules). localStorage works but is reset on each run.''',
 'ts': '''TRY-IT RUNNER: the real TypeScript 5.4 compiler (strict: true, target/module ES2022, lib ES2022 + DOM types) then a browser Web Worker
console. Type errors are printed like "main.ts(3,7): error TS2322: ..." and block the run. There is no real DOM at run time.
Top-level await works. Several files with lines "// file: main.ts" / "// file: shapes.ts" and local imports ("./shapes").
Compiler overrides go in tryit.tsconfig, e.g. {"experimentalDecorators": true}. A try_next item may deliberately cause a type error;
then its expect is just the code, for example "TS2322". No npm packages, no Node.js APIs.'''}

STYLE = '''You write one day of WiseLight, a free self-study course for complete beginners who want to become full stack developers
(Phase 1 Common Foundation is shared by the Java, .NET and MERN tracks). Voice: a friendly, patient mentor talking to one learner.
- Plain words, short sentences, one idea per paragraph. Define every technical term in plain words the first time you use it.
- Start from why it matters, then what it is, then how to use it. Use concrete, realistic examples (shops, schools, to-do lists).
- Never write "simply", "just", "obviously", "easy". No emoji except in "icon" fields.
- Inline formatting in any text field: `code` with backticks, **bold**, [link text](https://url). Write HTML tags ONLY inside backticks
  (for example `<nav>`). No other HTML or markdown. Text fields never contain code listings: code goes in code fields.
- Cover EVERY topic in the day's v7 topics list, using the exact names (for example `fieldset`, `async`, `cherry-pick`),
  in theory headings, paragraphs or points. Only use features already taught on earlier days or explained here.
- All code must be correct, complete, modern and runnable as described. Expected outputs must be exactly what the code prints.
- Return ONLY one JSON object, no markdown fences, no commentary.'''

SCHEMA_A = '''{
 "subtitle": "one sentence, max 20 words: what the learner can do after today",
 "read_minutes": 10,
 "hook": "2-3 sentences: a relatable situation that shows why today matters",
 "big_idea": "one sentence",
 "objectives": [EXACTLY 4 x {"icon": "one emoji", "title": "3-6 words starting with a verb", "text": "one sentence starting 'You will'"}],
 "analogy": {"text": "an everyday analogy in 2-3 sentences", "limit": "one sentence: where the analogy stops working"},
 "theory": [4 to 6 x {"icon": "emoji", "heading": "short heading", "paragraphs": ["2-4 short paragraphs"],
    "steps": ["optional ordered steps, else []"], "syntax": {"lang": "html|css|javascript|typescript|bash|text", "code": "a syntax template or tiny snippet with comments"} or null,
    "points": [3-5 x {"term": "bold lead-in", "text": "one sentence, max 25 words"}], "table": {"head": [".."], "rows": [[".."]]} or null,
    "callouts": [0-2 x {"type": "info|warn", "text": ".."}]}],
 "key_terms": [6-8 x {"term": "..", "def": "one plain sentence"}],
 "visual": {"title": "..", "caption": "one sentence", "nodes": [3-5 x {"kind": "src|proc|out", "label": "1-2 words", "sub": "max 26 characters"}],
    "text_version": "ASCII version of the same flow", "how_to_see": "2-3 sentences: how to see this for real with the tools in the visualizer column"},
 "checkpoint": {"q": "one question that checks the big idea", "a": "2-3 sentence answer"}
}'''

# Part C was split out of Part A (A was hitting the token limit and getting cut off).
SCHEMA_C = '''{
 "examples": [EXACTLY 3 x {"title": "short, starts with a verb", "why": "1-2 sentences", "steps": ["3-5 short steps explaining the code"],
    "lang": "html|css|javascript|typescript|bash|text", "code": "complete example", "output": "exact printed output, or what the page shows, or \\"\\""}],
 "tryit": {"title": "max 7 words", "intro": "2 sentences: what the program does and what to look at",
    "code": "js/ts mode: the full program", "panes": {"html": "..", "css": "..", "js": ".."} (html mode only, instead of code),
    "stdin": ["answers for prompt(), optional"], "tsconfig": {} (ts mode, optional),
    "expect": "an exact substring of what the original program prints",
    "try_next": [EXACTLY 3 x {"text": "1-2 sentences: what to change and what the learner will see (state the result)",
        "pane": "code (js/ts) or html|css|js (html mode)", "code": "the COMPLETE program or pane after the change", "expect": "exact substring printed after the change"}]}
}'''

SCHEMA_B = '''{
 "lab_brief": "3-5 sentences: step-by-step instructions for the v7 hands-on lab, done on the learner's own computer",
 "practice": [EXACTLY 4 x {"title": "..", "text": "the task, including the exact expected output", "hint": "1-2 sentences",
    "solution_lang": "js|ts|html|css|bash|text", "solution": "complete working solution"}] (easy to harder),
 "assignments": [EXACTLY 3 x {"title": "A1: ..", "text": "a larger task; tier 1, 2, 3 in increasing difficulty"}],
 "quiz": [EXACTLY 5 x {"q": "..", "options": [4 strings, no letters], "correct": 0-3 (vary the position), "short": "3-5 word label", "explain": "2 sentences"}],
 "interview": [EXACTLY 3 x {"level": "basic|inter|adv", "q": "..", "a": "3-5 sentences"}] (first basic, then harder),
 "mistakes": [EXACTLY 4 x {"title": "the mistake", "text": "why it happens and the fix"}],
 "summary": [6-8 takeaways, one sentence each],
 "tomorrow": "one sentence previewing the next day",
 "cheatsheet": [8-12 x {"syntax": "..", "desc": "..", "example": ".."}],
 "flashcards": [EXACTLY 8 x {"q": "..", "a": ".."}]RESOURCES
}'''

def day_context(day):
    t, sub = TITLES[day]; mc, mn = MOD[day]; v = V7ROWS[day]
    prev = '; '.join(f'Day {d}: {TITLES[d][0]}' for d in range(1, day))
    nxt = f'Day {day+1}: {TITLES[day+1][0]}' if day < 42 else 'Phase 2 (databases / back end, depending on track)'
    return (f'DAY {day} of 42 - "{t}" ({sub}). Module {mc} {mn}.\n'
            f'v7 TOPICS (cover all): {v["topics"]}\nv7 HANDS-ON LAB: {v["lab"]}\nv7 VISUALIZER: {v["viz"]}\n'
            f'Earlier days: {prev or "none (this is the first day)"}\nNext: {nxt}\nTRY-IT MODE: {MODE[day]}\n{RUNNER[MODE[day]]}\n{APIS}')

# ---------------------------------------------------------------- LLM
_WC = None
def call(system, user, maxtok=14000):
    global _WC
    from databricks.sdk import WorkspaceClient
    if _WC is None: _WC = WorkspaceClient()
    hdr = _WC.config.authenticate(); hdr['Content-Type'] = 'application/json'
    r = requests.post(_WC.config.host.rstrip('/') + f'/serving-endpoints/{ENDPOINT}/invocations', headers=hdr,
                      json={'messages': [{'role': 'system', 'content': system}, {'role': 'user', 'content': user}], 'max_tokens': maxtok}, timeout=1200)
    r.raise_for_status()
    c = r.json()['choices'][0]['message']['content']
    if isinstance(c, list): c = ''.join(p.get('text', '') for p in c if isinstance(p, dict))
    return c

def parse_json(txt):
    t = txt.strip()
    t = re.sub(r'^```(?:json)?\s*', '', t); t = re.sub(r'\s*```$', '', t)
    t = t[t.find('{'): t.rfind('}') + 1]
    try:
        return json.loads(t, strict=False)
    except json.JSONDecodeError:
        try:
            import json_repair
            J = json_repair.loads(t)
            if isinstance(J, dict) and J: return J
        except ImportError:
            pass
        raise

def _n(x): return len(x) if isinstance(x, list) else -1
def check_A(J, day):
    p = []
    if _n(J.get('objectives')) != 4: p.append('objectives must have exactly 4 items')
    if not 4 <= _n(J.get('theory')) <= 6: p.append('theory must have 4 to 6 sections')
    if not 6 <= _n(J.get('key_terms')) <= 8: p.append('key_terms must have 6 to 8 items')
    V = J.get('visual') or {}
    if not 3 <= _n(V.get('nodes')) <= 5: p.append('visual.nodes must have 3 to 5 items')
    return p
def check_C(J, day):
    p = []
    if _n(J.get('examples')) != 3: p.append('examples must have exactly 3 items')
    T = J.get('tryit') or {}
    if MODE[day] == 'html' and not (T.get('panes') or {}).get('html'): p.append('html mode: tryit.panes.html is required')
    if MODE[day] != 'html' and not T.get('code'): p.append('tryit.code is required')
    if not T.get('expect'): p.append('tryit.expect is required')
    if _n(T.get('try_next')) != 3: p.append('tryit.try_next must have exactly 3 items')
    elif any(not (x.get('code') and x.get('expect')) for x in T['try_next']): p.append('every try_next item needs code and expect')
    return p
def check_B(J, day):
    p = []
    for k, n in (('practice', 4), ('assignments', 3), ('quiz', 5), ('interview', 3), ('mistakes', 4), ('flashcards', 8)):
        if _n(J.get(k)) != n: p.append(f'{k} must have exactly {n} items')
    for q in J.get('quiz') or []:
        if _n(q.get('options')) != 4 or q.get('correct') not in (0, 1, 2, 3): p.append('each quiz item needs 4 options and correct 0-3'); break
    if not 6 <= _n(J.get('summary')) <= 8: p.append('summary must have 6 to 8 items')
    if not 8 <= _n(J.get('cheatsheet')) <= 12: p.append('cheatsheet must have 8 to 12 rows')
    if day in MOD_LAST and _n(J.get('resources')) < 4: p.append('resources must have 5 items')
    return p
def banned(J):
    s = json.dumps(J)
    return ['do not use or mention any wiselight.dev / WiseLight API host'] if re.search(r'wiselight\.(dev|com|io)|api\.wiselight', s, re.I) else []

def gen_part(day, part, extra='', tries=3):
    path = f'{GEN}/d{day:02d}_{part}.json'
    if os.path.exists(path): return json.load(open(path))
    if part in ('A', 'C'): schema = SCHEMA_A if part == 'A' else SCHEMA_C
    else:
        res = ''
        if day in MOD_LAST:
            c, n, a, b = MOD_LAST[day]
            res = (f',\n "resources": [5 x {{"title": "..", "url": "https://..", "desc": "one sentence"}}] free, well-known, stable pages for the WHOLE Module {c} {n} '
                   f'(Days {a}-{b}); prefer developer.mozilla.org, web.dev, javascript.info, git-scm.com, docs.github.com, getbootstrap.com, typescriptlang.org, regex101.com, w3.org')
        schema = SCHEMA_B.replace('RESOURCES', res)
    user = day_context(day) + f'\n\nWrite PART {part} of the lesson as JSON with exactly this shape:\n{schema}\n{extra}'
    last = None
    for i in range(tries):
        try:
            raw = call(STYLE, user)
            open(f'{GEN}/raw_d{day:02d}_{part}_{i}.txt', 'w').write(raw)
            J = parse_json(raw)
        except json.JSONDecodeError as e:
            last = f'JSONDecodeError: {e}'
            if 'not valid JSON' not in user:
                user += ('\n\nIMPORTANT: your previous answer was not valid JSON. Escape every double quote inside strings as \\" '
                         'and every newline as \\n, especially inside code. No trailing commas. Return only the JSON object.')
            continue
        except Exception as e:
            last = f'{type(e).__name__}: {e}'; time.sleep(5); continue
        probs = {'A': check_A, 'B': check_B, 'C': check_C}[part](J, day) + banned(J)
        if not probs:
            json.dump(J, open(path, 'w'), ensure_ascii=False, indent=1); return J
        last = '; '.join(probs)
        user += f'\n\nYour previous answer had these problems, fix them: {last}'
    raise RuntimeError(f'day {day} part {part} failed: {last}')

def load_day(day):
    J = {}
    for part in 'ABC':
        f = f'{GEN}/d{day:02d}_{part}.json'
        if os.path.exists(f): J.update(json.load(open(f)))
    return J

def parts_needed(d):
    a = f'{GEN}/d{d:02d}_A.json'
    old_full_a = os.path.exists(a) and 'tryit' in json.load(open(a))   # days made before the A/C split
    return ['A', 'B'] if old_full_a else ['A', 'B', 'C']
def day_ready(d): return all(os.path.exists(f'{GEN}/d{d:02d}_{p}.json') for p in parts_needed(d))

def run_days(days, workers=6):
    jobs = [(d, p) for d in days for p in parts_needed(d) if not os.path.exists(f'{GEN}/d{d:02d}_{p}.json')]
    done, failed = [], []
    with cf.ThreadPoolExecutor(workers) as ex:
        fut = {ex.submit(gen_part, d, p): (d, p) for d, p in jobs}
        for f in cf.as_completed(fut):
            try: f.result(); done.append(fut[f])
            except Exception as e: failed.append((fut[f], str(e)[:200]))
    return done, failed

# ---------------------------------------------------------------- render
def esc(s): return _H.escape(str(s), quote=False)
def attr(s): return _H.escape(str(s), quote=True)
def inl(s):
    s = esc(s)
    codes = []
    def keep(m):
        codes.append('<code>' + m[1] + '</code>'); return f'\x00{len(codes)-1}\x00'
    s = re.sub(r'`([^`]+)`', keep, s)                       # protect code spans (e.g. `2 ** 3`, `"\n"`)
    s = s.replace('\\n', '\n')                               # literal \n in prose -> line break
    s = re.sub(r'\*\*(?=\S)([^*\x00]+?)\*\*', r'<strong>\1</strong>', s)   # bold text has no asterisks (masks like ****5678 stay)
    s = re.sub(r'\*\*(?=\S)((?:[^*]|\x00\d+\x00)+?)\*\*', r'<strong>\1</strong>', s)  # **`code`** bold code
    s = re.sub(r'\[([^\]]+)\]\((https?://[^)\s]+)\)', r'<a href="\2" target="_blank" rel="noopener">\1</a>', s)
    s = re.sub(r'\x00(\d+)\x00', lambda m: codes[int(m[1])], s)
    return s.replace('\n', '<br>')
def blocks(s):
    """Text that may contain paragraphs or ``` fences -> <p> and code blocks."""
    out = []
    for i, chunk in enumerate(re.split(r'```[a-zA-Z]*\n?', str(s))):
        if i % 2: out.append(cb('code', chunk.strip('\n')))
        else:
            out += ['<p>' + inl(p.strip()) + '</p>' for p in re.split(r'\n\s*\n', chunk) if p.strip()]
    return ''.join(out)
LANG_LABEL = {'js': 'javascript', 'ts': 'typescript'}
def cb(label, code, extra=''):
    return (f'<div class="code-block{extra}"><div class="code-header"><span class="code-label">{esc(label)}</span>'
            f'<button class="code-copy">\U0001F4CB Copy</button></div><pre>{esc(code)}</pre></div>')

def svg(day, V):
    nodes = V['nodes'][:5]; n = len(nodes); w = (720 - (n - 1) * 40) / n
    t, dd = f'dg{day:02d}t', f'dg{day:02d}d'
    P = [f'<svg aria-labelledby="{t} {dd}" role="img" viewBox="0 0 760 126" xmlns="http://www.w3.org/2000/svg"><title id="{t}">{esc(V.get("title", ""))}</title>'
         f'<desc id="{dd}">{esc(V.get("caption", ""))}</desc><defs><marker id="ah" markerHeight="7" markerWidth="7" orient="auto-start-reverse" refX="8" refY="5" viewBox="0 0 10 10">'
         '<path class="ah" d="M0,0 L10,5 L0,10 z"></path></marker></defs>']
    for i, nd in enumerate(nodes):
        x = 20 + i * (w + 40); cx = x + w / 2
        k = nd.get('kind') if nd.get('kind') in ('src', 'proc', 'out') else 'proc'
        P.append(f'<g class="nd k-{k}"><rect height="86" rx="12" width="{w:g}" x="{x:g}" y="20"></rect><circle class="badge" cx="{x+16:g}" cy="36" r="10"></circle>'
                 f'<text class="bn" dominant-baseline="central" text-anchor="middle" x="{x+16:g}" y="36">{i+1}</text>'
                 f'<text class="lb" dominant-baseline="middle" text-anchor="middle" x="{cx:g}" y="54">{esc(nd.get("label", ""))}</text>')
        lines = textwrap.wrap(str(nd.get('sub', '')), max(8, int(w / 7.2)))[:2]
        for ln, y in zip(lines, [84] if len(lines) == 1 else [78, 90]):
            P.append(f'<text class="sb" dominant-baseline="middle" text-anchor="middle" x="{cx:g}" y="{y}">{esc(ln)}</text>')
        P.append('</g>')
        if i < n - 1:
            P.append(f'<line class="ar" marker-end="url(#ah)" x1="{x+w+4:g}" x2="{x+w+34:g}" y1="63" y2="63"></line>')
    return ''.join(P) + '</svg>'

TABS = [('objectives', '\U0001F3AF Objectives'), ('theory', '\U0001F4DA Theory'), ('visual', '\U0001F3A8 Visual'), ('checkpoint', '\u23F8\uFE0F Check'),
        ('code', '\U0001F4BB Code'), ('practice', '\U0001F3CB Practice'), ('assignments', '\U0001F4DD Assignments'), ('quiz', '\U0001F4CA Quiz'),
        ('answers', '\u2705 Answers'), ('interview', '\U0001F3A4 Interview'), ('mistakes', '\u26A0\uFE0F Mistakes'), ('summary', '\U0001F4CB Summary'),
        ('cheatsheet', '\U0001F4C4 Cheat Sheet'), ('flashcards', '\U0001F3A0 Flashcards')]

def entry_first(code):
    """webrunner runs the FIRST '// file:' section; move main.* to the front if the model put it later."""
    if not code or '// file:' not in code: return code
    parts = re.split(r'(?m)^(?=// file:)', code)
    head, files = (parts[0], parts[1:]) if not parts[0].startswith('// file:') else ('', parts)
    if head.strip() or len(files) < 2: return code
    mi = next((i for i, f in enumerate(files) if re.match(r'// file:\s*main\.', f)), 0)
    if mi == 0: return code
    files = [files[mi]] + files[:mi] + files[mi + 1:]
    return ''.join(f if f.endswith('\n') else f + '\n' for f in files).rstrip('\n') + '\n'

def tryit_block(day, T):
    mode = MODE[day]
    at = f' data-wl-web="{mode}"'
    if T.get('stdin'): at += ' data-wl-stdin="' + attr('\\n'.join(str(x).replace('\n', ' ') for x in T['stdin'])) + '"'
    if mode == 'ts' and T.get('tsconfig'): at += " data-wl-tsconfig='" + attr(json.dumps(T['tsconfig'])) + "'"
    if mode == 'html':
        panes = T.get('panes') or {}
        inner = ''.join(f'<pre data-lang="{k}">{esc(panes[k])}</pre>' for k in ('html', 'css', 'js') if panes.get(k))
        label = 'html \u00b7 try_it.html'
    else:
        inner = f'<pre>{esc(entry_first(T["code"]))}</pre>'
        label = 'javascript \u00b7 try_it.js' if mode == 'js' else 'typescript \u00b7 try_it.ts'
    return (f'<div class="code-block"{at}><div class="code-header"><span class="code-label">{label}</span>'
            f'<button class="code-copy">\U0001F4CB Copy</button></div>{inner}</div>')

def render(day, J):
    title, _sub = TITLES[day]; mc, mn = MOD[day]; v = V7ROWS[day]
    A = '../../../../assets/'
    P = []
    P.append(f'<!DOCTYPE html>\n<html data-theme="light" lang="en">\n<head>\n<meta charset="utf-8"/>\n<meta content="width=device-width, initial-scale=1.0" name="viewport"/>\n'
             f'<title>Day {day} \u2014 {esc(title)}</title>\n<link href="{A}css/main.css?v=12" rel="stylesheet"/>\n<link href="{A}css/pyrunner.css?v=4" rel="stylesheet"/>\n'
             f'<link href="{A}css/webrunner.css?v=1" rel="stylesheet"/>\n</head>\n<body>\n<div class="sidebar" id="sidebar"></div>\n<main class="main-content">\n')
    P.append(f'<div class="topbar"><div class="breadcrumb"><a href="../../../../index.html">\U0001F3E0</a><span class="sep">\u203a</span><a href="index.html">Phase 1 \u2014 Common Foundation</a>'
             f'<span class="sep">\u203a</span><span class="current">Day {day}</span></div><div class="topbar-right"><button class="btn btn-primary btn-sm" data-day="day-{day:02d}" data-phase="{PHASE_KEY}" id="markCompleteBtn">\u2713 Mark Complete</button>'
             '<button class="theme-toggle" id="themeToggle">Theme</button></div></div>\n<div class="page">\n')
    P.append(f'<div class="meta-bar"><div class="meta-item">\U0001F4C5 <span>Day {day} of 42</span></div><div class="meta-item">\U0001F9E9 <span>Module {mc} \u2014 {esc(mn)}</span></div>'
             '<div class="meta-item">\u23F1\uFE0F <span>~3 hrs</span></div><div class="meta-item">\U0001F4DD <span>5-question quiz</span></div></div>\n')
    P.append(f'<h1 style="font-size:1.4rem;font-weight:800;margin-bottom:6px">Day {day} \u2014 {esc(title)}</h1>\n<p class="text-sm" style="color:var(--text-secondary);margin-bottom:0">{inl(J["subtitle"])}</p>\n')
    tabs = TABS + ([('resources', '\U0001F517 Resources')] if J.get('resources') and day in MOD_LAST else [])
    P.append('<div class="section-tabs">\n' + ''.join(f'<button class="tab-btn{" active" if i == 0 else ""}" data-tab="{k}">{lab}</button>\n' for i, (k, lab) in enumerate(tabs)) + '</div>\n')
    # objectives
    P.append(f'<div class="tab-pane active" id="objectives"><div class="wl-hook"><div class="wl-hook-top"><span class="wl-hook-label">Why this matters</span><span class="wl-readtime">About {int(J.get("read_minutes") or 10)} min</span></div>'
             f'<p class="wl-hook-text">{inl(J["hook"])}</p><p class="wl-bigidea"><strong>Big idea:</strong> {inl(J["big_idea"])}</p></div><div class="section-heading">\U0001F3AF Objectives</div><div class="obj-list">\n')
    for o in J['objectives']:
        ic = esc(o.get('icon') or '\u2705')
        P.append(f'<div class="obj-item"><span class="obj-icon">{ic}</span><div class="obj-text"><strong>{inl(o["title"])}</strong>{inl(o["text"])}</div></div>\n')
    P.append('</div></div>\n')
    # theory
    P.append('<div class="tab-pane" id="theory">\n')
    for i, s in enumerate(J['theory']):
        ic = esc(s.get('icon') or '\U0001F4D6')
        P.append(f'<div class="section-block"><div class="section-heading">{ic} {inl(s["heading"])}</div>\n')
        P += [f'<p>{inl(p)}</p>\n' for p in s.get('paragraphs') or []]
        if s.get('steps'): P.append('<ol class="wl-steps">' + ''.join(f'<li>{inl(x)}</li>' for x in s['steps']) + '</ol>\n')
        if s.get('syntax') and s['syntax'].get('code'): P.append(cb(f'{s["syntax"].get("lang", "text")} \u00b7 syntax', s['syntax']['code'], ' wl-syntax') + '\n')
        if s.get('points'): P.append('<ul class="wl-points">' + ''.join(f'<li><strong>{inl(x["term"])}</strong> {inl(x["text"])}</li>' for x in s['points']) + '</ul>\n')
        tb = s.get('table')
        if tb and tb.get('head') and tb.get('rows'):
            P.append('<div class="wl-table-wrap"><table class="cheat-table"><tr>' + ''.join(f'<th>{inl(h)}</th>' for h in tb['head']) + '</tr>'
                     + ''.join('<tr>' + ''.join(f'<td>{inl(c)}</td>' for c in r) + '</tr>' for r in tb['rows']) + '</table></div>\n')
        if i == 0 and J.get('analogy'):
            an = J['analogy']
            P.append(f'<div class="callout tip"><span class="callout-icon">\U0001F4A1</span><div>{inl(an["text"])} <strong>Where the picture stops working:</strong> {inl(an.get("limit", ""))}</div></div>\n')
        for c in s.get('callouts') or []:
            warn = c.get('type') == 'warn'
            ccls, cic = ('warn', '\u26A0\uFE0F') if warn else ('info', '\u2139\uFE0F')
            P.append(f'<div class="callout {ccls}"><span class="callout-icon">{cic}</span><div>{inl(c["text"])}</div></div>\n')
        P.append('</div>\n')
    P.append('<div class="section-block"><div class="section-heading">\U0001F4D6 Key terms</div><dl class="wl-terms">' + ''.join(f'<dt>{inl(k["term"])}</dt><dd>{inl(k["def"])}</dd>' for k in J['key_terms']) + '</dl></div></div>\n')
    # visual
    V = J['visual']
    P.append(f'<div class="tab-pane" id="visual"><h2>See it</h2><figure class="wl-diagram">{svg(day, V)}<figcaption><strong>{inl(V.get("title", ""))}.</strong> {inl(V.get("caption", ""))}</figcaption></figure>\n'
             f'<div class="callout info"><span class="callout-icon">\U0001F52D</span><div><strong>See it run:</strong> {inl(v["viz"].replace("**", ""))}</div></div>\n'
             f'<p>{inl(V.get("how_to_see", ""))}</p>\n<details class="wl-more"><summary>Text version of the diagram</summary><pre class="wl-ascii">{esc(V.get("text_version", ""))}</pre></details>\n</div>\n')
    ck = J['checkpoint']
    P.append(f'<div class="tab-pane" id="checkpoint"><div class="wl-check"><div class="wl-check-label">Pause and check</div><p class="wl-check-q">{inl(ck["q"])}</p>'
             f'<p class="wl-check-hint">Say your answer out loud or jot it down, then reveal.</p><details><summary>Reveal answer</summary><p>{inl(ck["a"])}</p></details></div></div>\n')
    # code
    P.append('<div class="tab-pane" id="code"><div class="section-heading">\U0001F4BB Code Examples</div>\n')
    for i, e in enumerate(J['examples']):
        h3c = ' class="mt-16"' if i else ''
        P.append(f'<h3{h3c}>Example {i+1} \u2014 {inl(e["title"])}</h3><div class="wl-why"><p><strong>Why it matters:</strong> {inl(e["why"])}</p>'
                 + ('<ol class="wl-steps">' + ''.join(f'<li>{inl(x)}</li>' for x in e.get('steps') or []) + '</ol>' if e.get('steps') else '') + '</div>\n')
        P.append(cb(LANG_LABEL.get(e.get('lang'), e.get('lang') or 'text'), e['code']) + '\n')
        if str(e.get('output') or '').strip(): P.append(cb('output', e['output']) + '\n')
    T = J['tryit']
    P.append(f'<h3 class="mt-16">Try it in your browser \u2014 {inl(T["title"])}</h3><p>{inl(T["intro"])} Select <strong>\u25B6 Run</strong> (or press Ctrl+Enter) to run it in your browser, then change the code and run it again.</p>\n')
    P.append(tryit_block(day, T) + '\n')
    P.append('<p><strong>Try next:</strong></p><ul class="wl-try-next">' + ''.join(f'<li>{inl(x["text"])}</li>' for x in T['try_next']) + '</ul></div>\n')
    # practice
    P.append(f'<div class="tab-pane" id="practice"><div class="section-heading">\U0001F3CB Practice</div><div class="card mb-12"><div class="card-title">Hands-on lab: {inl(v["lab"].replace("**", ""))}</div>{blocks(J["lab_brief"])}</div>\n')
    def ex(i, x):
        return (f'<div class="card mb-12"><div class="card-title">Exercise {i+1}: {inl(x["title"])}</div>{blocks(x["text"])}<p class="text-sm"><strong>Hint:</strong> {inl(x.get("hint", ""))}</p>'
                f'<details class="wl-more"><summary>Show a solution</summary>{cb(x.get("solution_lang") or "text", x["solution"])}</details></div>')
    pr = J['practice']
    P.append(''.join(ex(i, x) for i, x in enumerate(pr[:2])) + '\n')
    if len(pr) > 2: P.append('<details class="wl-more"><summary>More practice</summary>' + ''.join(ex(i + 2, x) for i, x in enumerate(pr[2:])) + '</details>\n')
    P.append('</div>\n')
    # assignments
    P.append('<div class="tab-pane" id="assignments"><div class="section-heading">Challenge yourself</div><details class="wl-more"><summary>Challenge assignments (optional)</summary>\n')
    for i, a in enumerate(J['assignments'][:3]):
        col = ['green', 'orange', 'red'][i]
        P.append(f'<div class="card mb-16"><div class="flex-center gap-8 mb-8"><span class="tag tag-{col}">Tier {i+1}</span></div><div class="card-title">{inl(a["title"])}</div>{blocks(a["text"])}</div>\n')
    P.append('</details></div>\n')
    # quiz + answers
    L = 'ABCD'; qs = J['quiz']
    P.append(f'<div class="tab-pane" id="quiz"><div class="section-heading">\U0001F4CA Quiz \u2014 Day {day}</div><div class="quiz-container" id="quizContainer">\n')
    for i, q in enumerate(qs):
        P.append(f'<div class="quiz-q"><div class="quiz-q-num">Q{i+1} of {len(qs)}</div><div class="quiz-q-text">{inl(q["q"])}</div><div class="quiz-options">'
                 + ''.join(f'<div class="quiz-opt" data-correct="{"true" if j == q["correct"] else "false"}">{L[j]}) {inl(o)}</div>' for j, o in enumerate(q['options'])) + '</div></div>\n')
    P.append('</div><div class="quiz-actions"><button class="btn btn-primary" id="quizSubmit">Submit</button><button class="btn btn-ghost" id="quizReset">Reset</button></div><div class="quiz-result" id="quizResult"></div></div>')
    P.append('<div class="tab-pane" id="answers"><div class="section-heading">\u2705 Answers</div>\n')
    for i, q in enumerate(qs):
        P.append(f'<div class="answer-item"><div class="answer-q">Q{i+1}: {inl(q.get("short", ""))}</div><div class="answer-correct">\u2705 {L[q["correct"]]}) {inl(q["options"][q["correct"]])}</div><div class="answer-explain">{inl(q.get("explain", ""))}</div></div>\n')
    P.append('</div>')
    # interview
    BADGE = {'basic': ('basic', 'Basic'), 'inter': ('inter', 'Intermediate'), 'adv': ('adv', 'Advanced')}
    P.append('<div class="tab-pane" id="interview"><div class="section-heading">\U0001F3A4 Interview Questions</div>\n')
    for x in J['interview']:
        c, lab = BADGE.get(x.get('level'), BADGE['inter'])
        P.append(f'<div class="iq-item"><div class="iq-header"><span class="iq-badge {c}">{lab}</span>{inl(x["q"])}<span class="iq-arrow">\u25B6</span></div><div class="iq-body">{inl(x["a"])}</div></div>\n')
    P.append('</div>')
    # mistakes
    P.append('<div class="tab-pane" id="mistakes"><div class="section-heading">\u26A0\uFE0F Mistakes</div>\n')
    for m in J['mistakes']:
        P.append(f'<div class="card mb-12"><div style="display:flex;gap:10px"><span style="font-size:1.3rem">\u274C</span><div><div class="card-title">{inl(m["title"])}</div><p>{inl(m["text"])}</p></div></div></div>\n')
    P.append('</div>')
    # summary
    tl = f'Tomorrow (Day {day+1}):' if day < 42 else 'Next up (Phase 2):'
    P.append(f'<div class="tab-pane" id="summary"><div class="section-heading">\U0001F4CC Summary</div><div class="card mb-16"><div class="card-title mb-12">Day {day} Key Takeaways</div><ul>'
             + ''.join(f'<li>{inl(x)}</li>' for x in J['summary']) + '</ul></div>\n'
             f'<div class="callout tip"><span class="callout-icon">\U0001F680</span><div><strong>{tl}</strong> {inl(J.get("tomorrow", ""))}</div></div></div>\n')
    P.append('<div class="tab-pane" id="cheatsheet"><div class="section-heading">\U0001F4C4 Cheat Sheet</div><div class="wl-table-wrap"><table class="cheat-table"><tr><th>Syntax</th><th>Description</th><th>Example</th></tr>'
             + ''.join(f'<tr><td><code>{esc(r["syntax"])}</code></td><td>{inl(r["desc"])}</td><td><code>{esc(r["example"])}</code></td></tr>' for r in J['cheatsheet']) + '</table></div></div>\n')
    nfc = len(J['flashcards'])
    P.append(f'<div class="tab-pane" id="flashcards"><div class="section-heading">\U0001F3A0 Flashcards</div><div class="flashcard-area"><div class="flashcard-wrap"><div id="flashcardArea"></div></div>'
             f'<div class="fc-nav"><button class="btn btn-ghost btn-sm" id="fcPrev">\u25C0 Prev</button><span class="fc-counter" id="fcCounter">1/{nfc}</span><button class="btn btn-ghost btn-sm" id="fcNext">Next \u25B6</button></div>'
             '<div class="fc-actions"><button class="btn btn-ghost btn-sm btn-known" id="fcKnown">\u2705 Known</button><button class="btn btn-ghost btn-sm btn-review" id="fcReview">\U0001F501 Review</button></div></div></div>\n')
    if 'resources' in dict(tabs):
        c, n, a, b = MOD_LAST[day]
        P.append(f'<div class="tab-pane" id="resources"><div class="section-heading">\U0001F517 Resources for Module {c} \u2014 {esc(n)} (Days {a}\u2013{b})</div>\n'
                 + ''.join(f'<div class="card mb-12"><div class="card-title"><a href="{attr(r["url"])}" target="_blank" rel="noopener">{esc(r["title"])}</a></div><p>{inl(r.get("desc", ""))}</p></div>\n' for r in J['resources'] if str(r.get('url', '')).startswith('https://'))
                 + '</div>\n')
    prev = ('index.html', '\u2190 Phase 1 overview') if day == 1 else (f'day-{day-1:02d}.html', f'\u2190 Day {day-1} \u2014 {esc(TITLES[day-1][0])}')
    nxt = ('index.html', 'Phase 1 overview \u2192') if day == 42 else (f'day-{day+1:02d}.html', f'Day {day+1} \u2014 {esc(TITLES[day+1][0])} \u2192')
    P.append(f'<div class="day-nav"><a class="btn btn-ghost prev-btn" href="{prev[0]}">{prev[1]}</a><a class="btn btn-primary next-btn" href="{nxt[0]}">{nxt[1]}</a></div></div></main>\n')
    fc = json.dumps([{'q': x['q'], 'a': x['a']} for x in J['flashcards']], ensure_ascii=False).replace('</', '<\\/')
    P.append(f'<script>window.FLASHCARD_DATA = {fc};</script>\n<script src="{A}js/curricula.js?v=13"></script>\n<script src="{A}js/app.js?v=15"></script>\n'
             f'<script src="{A}js/webrunner.js?v=2"></script>\n<script>window.CDE_ACTIVE_PAGE = \'{PHASE_KEY}\';</script>\n</body>\n</html>\n')
    return ''.join(P)

def render_days(days):
    out = {}
    for d in days:
        if d == 1: continue   # Day 1 is hand-maintained (generated earlier, then edited)
        if not day_ready(d): out[d] = 'missing json'; continue
        try:
            html = render(d, load_day(d)); open(f'{D}/day-{d:02d}.html', 'w').write(html); out[d] = len(html)
        except Exception as e:
            out[d] = f'render error {type(e).__name__}: {e}'
    return out

def tests_for(day):
    """Runnable checks for the browser audit: try-it + try-next with their expected substrings."""
    J = load_day(day); T = J['tryit']
    t = [{'name': 'tryit', 'pane': None, 'code': None, 'expect': T['expect']}]
    for i, x in enumerate(T['try_next']):
        t.append({'name': f'next{i+1}', 'pane': x.get('pane') or ('js' if MODE[day] == 'html' else 'code'), 'code': x['code'] if MODE[day] == 'html' else entry_first(x['code']), 'expect': x['expect']})
    return t
