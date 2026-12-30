# WiseLight — Course Authoring Skills (Application-wide Standard)

**Status:** Active standard for every curriculum, phase and day in WiseLight.
**Version:** 1.0 — 27 Dec 2026
**Reference implementations:**
* General lesson style: `phase-01_Python/` (Phase 1 Python, especially `day-05.html`)
* SQL lessons: `phase-02_SQL/` (reviewed pilot for SQL standards)

Every new or updated lesson must meet this standard. When a rule here conflicts with older content, this document wins. Changes to the standard are logged in the Change log at the end.

---

## 1. Core teaching principles

1. **Write for beginners.** Use plain language, short sentences, second person ("you"), and a calm, professional tone.
2. **Define every term the first time it appears.** Never assume prior knowledge.
3. **Explain both how and why.** Each concept says what it does, how it works, and why a data engineer cares.
4. **Use analogies, with limits.** Each lesson has at least one everyday analogy, and the analogy says where it stops working.
5. **Make it easy to skim before asking for deep reading.** A learner should get the main idea from headings, bold keywords, bullets, tables and code alone.
6. **Make examples complete.** Every example should be runnable or clearly marked read-only, with the reason.
7. **Match the runner to the subject.** A lesson's interactive runner must be in the same language as the lesson (see Section 5).
8. **Never invent facts.** Content must be technically correct, and AI-assisted content must be reviewed by a subject expert before release.
9. **Keep assessments stable.** Quiz questions, options and correct answers are not changed during a style update unless a review explicitly asks for it.

---

## 2. Standard lesson (day page) structure

Tabs appear in this order. Each tab is a `.tab-pane` with a matching tab button; there must be no orphan panes.

| # | Tab | Required elements |
| --- | --- | --- |
| 1 | Objectives | `.wl-hook` ("Why this matters", reading time, one-line big idea) and exactly 4 `.obj-item` entries (icon + bold objective + one-line reason) |
| 2 | Theory | 4–6 `.section-block` sections (Section 3), then the Key terms block |
| 3 | Visual | Inline SVG `.wl-diagram`; any old ASCII diagram goes in `details.wl-more` |
| 4 | Pause and check | `.wl-check`: one recall question with a reveal answer |
| 5 | Code | Worked examples (Section 4) plus one "Try it in your browser" runnable block |
| 6 | Practice | Up to 3 visible exercises; the rest go in `details.wl-more` |
| 7 | Assignments | Wrapped in `details.wl-more` (optional, tiered) |
| 8 | Quiz | Questions, options and correct flags are kept stable |
| 9 | Answers | Every answer has an `.answer-explain` of at least 40 characters (Phases 6–8 use `.card` answers with the explanation in the card text) |
| 10 | Interview | 3 real `.iq-item` questions with model answers; no placeholders |
| 11 | Mistakes (Pitfalls) | Extra pitfall cards (beyond the first few) collapsed in `details.wl-more` |
| 12 | Summary | Key takeaways |
| 13 | Cheat sheet | Syntax, description and example table |
| 14 | Flashcards | Flip cards marked Known or Needs Review |

Pane ids in order: `objectives, theory, visual, checkpoint, code, practice, assignments, quiz, answers, interview, mistakes, summary, cheatsheet, flashcards`.

### 2.1 Objectives hook
* "Why this matters" + reading time ("About N min") + **big idea** in one sentence.
* 4 objectives, each: icon, `<strong>` objective, one-line detail of why it matters.

### 2.2 Visual diagram
* Inline SVG, viewBox 760×126, 3–4 nodes in a left-to-right flow.
* Node classes: `g.nd.k-src` (source), `k-proc` (process), `k-store` (storage), `k-out` (output), `k-bad` (failure or anti-pattern).
* Caption explains the flow in one sentence.
* Legacy ASCII art is kept in `<details class="wl-more">` titled "Text version of the diagram (optional)".

### 2.3 Pause and check
* One question on the most important idea of the lesson.
* Prompt: "Say your answer out loud or jot it down, then reveal."
* The reveal answer explains why, not just what.

---

## 3. Theory standard (scannability)

Each theory section (`.section-block`) follows this exact order:

1. **Heading:** an emoji icon plus a title of 6 words or fewer (`.section-heading`).
2. **Intro:** one sentence of 28 words or fewer that defines the concept in plain words.
3. **Syntax template** (when the section introduces a statement, clause, command, function or API): a copyable `.code-block.wl-syntax`.
4. **Bullets:** 2–6 items in `ul.wl-points`. Each is 25 words or fewer and starts with a `<strong>` keyword.
5. **Reference table** (when there is a set or comparison): `.wl-table-wrap > table.cheat-table`.
6. **Preserved original elements** (tables and code blocks kept from earlier versions, unchanged).
7. **Callout** (optional): `.callout.tip | .info | .warn | .danger`, 45 words or fewer.

Rules:
* **No paragraphs beyond the intro.** Target average paragraph length is under 25 words, and the hard maximum is 40.
* **Analogy:** the first section has a `callout tip` with an everyday analogy that ends with where it stops working.
* **Common mistakes** go in `callout warn` (for example `= NULL` instead of `IS NULL`).
* **Allowed inline HTML** in text: `<strong>`, `<em>`, `<code>` only.
* **Key terms:** a `📖 Key terms` section with `<dl class="wl-terms">`, about 7 terms, always last in Theory.

### 3.1 Syntax templates
* Keywords are UPPERCASE and placeholders are lowercase descriptive names (`column1`, `table_name`, `condition`, `file_path`).
* One clause or argument group per line; SQL statements end with `;`.
* Label format: `<language> · syntax` (for example `sql · syntax`, `python · syntax`, `bash · syntax`).
* Syntax blocks are reference only and never runnable.

### 3.2 Reference tables
Use a table, never inline prose, for:
* Operators (comparison, arithmetic, logical, wildcard)
* Functions or commands with their purpose
* Clause or execution order
* "X vs Y" comparisons (for example INNER vs LEFT JOIN, list vs tuple, COPY vs ADD)

Table rules: 2–4 columns, a header row, a concrete example in every row (wrapped in `<code>`). The typical shape is `Operator | Meaning | Example`.

### 3.3 Keep the original reference elements
* When rewriting a lesson, every original table and syntax or code block in Theory must be kept unchanged and placed in the section it belongs to.
* If a newly written table or template duplicates an original, drop the new one and keep the original.
* Every correct point from the old version must survive the rewrite.

---

## 4. Code examples standard

* Each example has an `h3` title: `Example N — <short title>`.
* Under each title, a `.wl-why` note gives "Why it matters" in 1–2 sentences, plus `ol.wl-steps` with how it works step by step.
* Code is commented line by line where it helps a beginner, formatted one clause per line for SQL.
* Extra examples beyond the core ones go in `details.wl-more` ("More examples (optional)").
* Read-only examples (code that cannot run in the browser runner) get a `p.wl-sql-static` note (or the equivalent for other languages) that names the unsupported feature and suggests the runnable alternative.

### 4.1 "Try it in your browser" block (one per day)
* Title: `Try it in your browser — <title of 7 words or fewer>`.
* Intro of 1–2 sentences: what it shows and what to change.
* Runnable block in the lesson's own language (Section 5).
* SQL: 4–6 statements in lesson order, each preceded by a one-line `--` comment; at least 3 SELECTs; every SELECT except at most one must return rows on the sample data.
* Python: standard library only (unless the lesson is about a library the runner supports), no `input()` unless the block declares `data-wl-stdin`, prints readable output.
* Followed by **Try next:** 2–3 suggestions in `ul.wl-try-next`, each starting with a verb.

---

## 5. Runner standard (match the runner to the subject)

| Course type | Runner | Status |
| --- | --- | --- |
| SQL | Interactive SQLite console with tabular result sets (`sqlrunner.js`) | Implemented on Phase 2 |
| Python | Python REPL/editor using Pyodide (`pyrunner.js`) | Implemented on Phase 1 and on Python try-it blocks |
| Web / Frontend (HTML, CSS, JS) | Live HTML/CSS/JS preview container | **Planned — not yet built** |
| Shell, Docker, Kubernetes, Terraform, cloud CLIs, PySpark | No in-browser engine. Code stays read-only with an explanation; a Python simulation may be offered only as clearly labelled "simulation" | Interim rule |

Rules:
* A page must never present a runner in a different language from the lesson topic (for example, no Python shell wrapping SQL in a SQL lesson).
* Only blocks that have been **tested to pass** in the target engine are made runnable.
* Runners share one look (`.wl-run` from `pyrunner.css`) and one set of keyboard rules: Ctrl/⌘+Enter runs; Esc then Tab leaves the editor; Reset, Copy and Expand buttons are always present.

### 5.1 SQL runner (`assets/js/sqlrunner.js`, `assets/css/sqlrunner.css`)
* **Engine:** SQLite via sql.js 1.10.3 (WebAssembly) from `cdn.jsdelivr.net`, running inside a Blob Web Worker.
* **Markup:**
  * `<div class="code-block" data-wl-sql>` makes a block runnable.
  * `data-wl-db="empty"` starts from an empty database (for examples that create their own tables).
  * `data-wl-setup="..."` adds extra setup SQL that runs before the learner's code.
* **Sample database:** `window.WL_SQL_SEED` from `assets/js/sql-seed-<phase>.js` (Phase 2: `sql-seed-phase02.js`, 15 tables: customers, orders, order_items, products, employees, departments, sales, users, raw_* tables and others).
* **Fresh run:** every run starts from a fresh copy of the database, so learners cannot break anything.
* **Output:**
  * Each statement gets a numbered result table, showing up to 200 rows, with a row count.
  * NULLs are shown distinctly.
  * Statements that change data show "✓ Done · N rows changed".
  * Errors name the failing statement.
* **Tables browser:** lists each table with its columns and row count; selecting a name previews 10 rows.
* **Time limit:** 10 seconds per run; the worker is stopped after that.
* **Read-only exceptions:** PostgreSQL-only features (`MATERIALIZED VIEW`, `CREATE OR REPLACE`, `TRUNCATE`, `DATE_TRUNC`, `::` casts, `ILIKE`, `INTERVAL`, stored procedures) stay read-only with a note.
* **Page includes:** `pyrunner.css` + `sqlrunner.css`; scripts after `app.js`: `sql-seed-<phase>.js` then `sqlrunner.js`. Do not load `pyrunner.js` on pure SQL pages.

### 5.2 Python runner (`assets/js/pyrunner.js`, `assets/css/pyrunner.css`)
* **Engine:** Pyodide 0.26.4 (`https://cdn.jsdelivr.net/pyodide/v0.26.4/full/`) in a Blob Web Worker; 60-second limit.
* **Opt-in:** if any `.code-block[data-wl-run]` exists on a page, only marked blocks are runnable. Phase 1 uses label-based detection (python, hint, starter hint).
* **Built-in sample files:** `data/transactions.csv`, `sales.csv`, `north/south/west.csv`, `config/pipeline.json`, `cleaner.py`.
* **Packages:** loaded with `loadPackagesFromImports` (for example sqlite3, pandas, numpy). Snippets that use them must be checked in a real browser.
* **Syntax templates on Python pages:** label them `syntax · python` (not `python · syntax`). Any label starting with `python` becomes runnable on label-based pages, and a template with placeholders must not be runnable.
* **Try-it label on Phase 1:** `python · try_it.py` (label-based, no `data-wl-run`). Adding `data-wl-run` to one block on a Phase 1 page would switch the page to opt-in mode and turn off all other runnable blocks.
* **Project days** (for example Phase 1 Day 14): the project files are the runnable blocks; no separate try-it block is needed.

### 5.3 Web preview runner (to build)
* Planned: an editable HTML/CSS/JS panel with a sandboxed `<iframe>` preview (`sandbox="allow-scripts"`), live refresh and console output capture.
* Until it is built, web lessons must not use a Python runner.

---

## 6. Visual and accessibility standard

* **Contrast:** all text meets WCAG AA (at least 4.5:1) in both light and dark themes.
* **Light-theme callout colours** (`main.css` v7.6):

| Callout | Text | Background | Contrast |
| --- | --- | --- | --- |
| tip | `#065f46` | `#e6f6f1` | 6.9:1 |
| warn | `#713f12` | `#fff6e0` | 8.1:1 |
| info | `#0c3a7a` | `#e7f0fb` | 9.6:1 |
| danger | `#8a1c1c` | `#fdecee` | 8.1:1 |

* Inline `code` inside callouts in light theme: light background (`rgba(255,255,255,.75)`) with dark text (`#0f172a`).
* Quiz correct/wrong highlights and tags have their own light-theme colours. Never use pale hard-coded text colours (for example `#93c5fd` or `#fcd34d`) without a `[data-theme="light"]` override.
* The theme is set on `<html data-theme="light|dark">` (default light).
* Runners keep a dark IDE look in both themes.
* Interactive elements have ARIA labels, live regions for results and status, and keyboard access.

---

## 7. Technical conventions

* **Cache busting:** bump `?v=N` on every HTML file whenever a shared asset changes.

| Asset | Version |
| --- | --- |
| `main.css` | v=12 |
| `app.js` | v=12 |
| `curricula.js` | v=11 |
| `pyrunner.js` / `pyrunner.css` | v=3 |
| `sqlrunner.js` | v=2 |
| `sqlrunner.css` | v=1 |
| `sql-seed-phase02.js` | v=1 |

* **Search:** after any content change, run `tools/build_search_index.py` and bump `SEARCH_INDEX_V` in `app.js` (now `'2026-12-27d'`).
* **Backups:** before any bulk change, copy affected pages and assets to `_backup_2026-12-26/<version>_<purpose>/` (for example `v10_before_style`, `v11_before_sql`). Generated JSON is kept alongside (for example `v10_gen_json`).
* **CSS:** new rules are appended to `main.css` as a labelled block (`/* ── vX.Y: purpose ── */`).
* **Editing large files:** use scripted read/replace/write for bulk edits; patch small files directly.

---

## 8. Rollout process

1. **Pilot first:** apply changes to one phase (or 2–5 sample days), then review with the user before rolling out further. Phase 2 is the current SQL pilot.
2. **Back up** the affected pages and assets.
3. **Generate or author** the content and validate it automatically (Section 9).
4. **Apply** with a renderer, so the markup is identical across pages.
5. **Rebuild search and bump cache versions.**
6. **Verify** (Section 9) and record the result in the Change log.
7. **Subject-matter review** of AI-assisted text before release.

---

## 9. Verification checklist (must pass before release)

* [ ] 0 JavaScript errors on every changed page (jsdom or real browser).
* [ ] Every tab button activates its pane; 0 orphan panes.
* [ ] Each day has exactly one hook, diagram and checkpoint, and at least one runnable block in the correct language.
* [ ] Every runnable block executes without error in its real engine (sql.js for SQL, Pyodide or CPython for Python). SELECTs return rows where expected.
* [ ] Every original table and syntax block in Theory is still present.
* [ ] Quiz questions, options and correct flags are identical to the backup, unless a change was requested.
* [ ] No generation artifacts (`[[KEEP`, literal `\n`, `\"`, ```` ``` ````) in visible text.
* [ ] Theory metrics: average paragraph under 25 words, maximum 40; at least one syntax template per day where the topic has syntax; tables for every operator set or comparison.
* [ ] Light and dark contrast of at least 4.5:1 for all text.
* [ ] All search index anchors resolve; cache versions bumped on all pages (0 left on the old version).
* [ ] Manual check in a real browser, which can reach the CDN, for runner loading.

---

## 10. Change log

| Date | Change | Scope |
| --- | --- | --- |
| 27 Dec 2026 (v10) | Educator restyle using Phase 1 Python as the reference: hook, 4 objectives, analogies, Key terms, SVG diagrams, checkpoint, `.wl-why` notes, try-it blocks, answer explanations, 3 interview questions | Phases 2–28 (221 days) |
| 27 Dec 2026 (v11) | SQL standards: syntax templates, reference tables, bullet-first theory, original elements kept; SQL console (sql.js) replaces the Python runner; 45 tested consoles; PostgreSQL-only examples read-only with a note | Phase 2 (12 days) — pilot, awaiting review |
| 27 Dec 2026 (v11) | Light-theme contrast fix for callouts, quiz highlights and tags (`main.css` v7.6) | Site-wide |
| 27 Dec 2026 (v12) | Phase 1 brought up to this standard. Theory rebuilt with syntax templates (`syntax · python`), reference tables, bullets, an analogy callout and Key terms (7 per day); original callouts and `pre` blocks kept. `.wl-why` notes on every example. One tested "Try it in your browser" block with "Try next" on Days 1–13. Day 14: 4 objective items, Example titles, Key terms, a third interview question. Day 3: short answer explanation expanded. 21 technical corrections from a review pass (for example `//` with floats, what `and`/`or` return, `decode()` belongs to bytes, `isinstance` includes subclasses, decorator order, `json.load` return types). Runnable blocks 53 → 66; all 13 try-it blocks run in real Pyodide 0.26.4 (Node); 0 JS errors; quiz, practice, assignments and other panes unchanged. Backup `v12_before_phase1` | Phase 1 (14 days) |

### Pending (to bring other phases up to this standard)
* Apply the Section 3 theory standard (syntax templates, tables, bullets) to Phases 3–28 after the Phase 2 review.
* Replace Python simulations on SQL-flavoured lessons in other phases (for example Data Warehousing, dbt, Lakehouse SQL) with SQL consoles where SQLite supports the syntax.
* Build the Web preview runner (Section 5.3).
* Convert or adapt the PostgreSQL-only examples to SQLite-runnable versions where useful.
* Real-browser check of the sqlite3, pandas and numpy Python snippets.
* Subject-matter review of the AI-assisted Phase 1 theory text (v12).
