# WiseLight — Course Authoring Skills (Application-wide Standard)

**Status:** Active standard for every curriculum, phase and day in WiseLight.
**Version:** 1.6 — 30 Dec 2026 (v18 beginner load standard rolled out to all Cloud Data Engineer lessons; step-by-step visualizer, Section 5.7; Section 11: two-hour day, "Before you start", must know vs go deeper, hints and solutions, core path and electives)
**Reference implementations:**
* General lesson style: `curricula/cloud-data-engineer/phase-01_Python/` (Phase 1 Python, especially `day-05.html`)
* SQL lessons: `curricula/cloud-data-engineer/phase-02_SQL/` (reviewed pilot for SQL standards)

Every new or updated lesson must meet this standard. When a rule here conflicts with older content, this document wins. Changes to the standard are logged in the Change log at the end.

---

## 1. Core teaching principles

1. **Write for beginners, like a friendly mentor.** Use plain language, second person ("you"), and a warm, conversational, expressive tone. Talk the learner through ideas; avoid dense, textbook-style theory.
2. **Define every term the first time it appears.** Never assume prior knowledge.
3. **Explain both how and why.** Each concept says what it does, how it works, and why a data engineer cares.
4. **Lead with analogies, with limits.** Every theory section explains its idea through a vivid everyday analogy or relatable example, and the main analogy says where it stops working.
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

## 3. Theory standard (conversational and intuitive)

Theory should feel like a patient mentor explaining an idea at a whiteboard, not a textbook. There are **no word limits**; clarity and intuition come first. Each theory section (`.section-block`) follows this order:

1. **Heading:** an emoji icon plus a short, friendly title (`.section-heading`).
2. **Intro:** one or more short conversational paragraphs. Open with an everyday scenario, question or problem the learner can picture, then name the concept in plain words and say why a data engineer cares.
3. **Analogy:** a vivid everyday analogy (kitchen, post office, library, shop, traffic, and so on), either in the intro or in a `callout tip`. The main analogy of the day says where it stops working.
4. **Step-by-step logic** (when the idea is a process): walk through it in `ol.wl-steps`, one plain-language step per item.
5. **Syntax template** (when the section introduces a statement, clause, command, function or API): a copyable `.code-block.wl-syntax`.
6. **Bullets (required):** 3–6 items in `ul.wl-points`. Each starts with a `<strong>` keyword, covers one idea, and explains it conversationally, with a mini example where it helps. No word cap.
7. **Reference table** (when there is a set or comparison): `.wl-table-wrap > table.cheat-table`.
8. **Preserved original elements** (tables and code blocks kept from earlier versions, unchanged).
9. **Callout** (optional): `.callout.tip | .info | .warn | .danger`.

Voice rules:
* **Conversational:** "Imagine you run a bakery...", "Here is the trick...", "So what happens when...?" Short sentences are preferred but not capped.
* **Why before how:** say what problem the idea solves before describing the mechanics.
* **Relatable examples:** shop orders, deliveries, playlists, bank statements and similar everyday data.
* **Define jargon on first use** and keep code names in `<code>`.
* **Accuracy beats charm:** an analogy never replaces or changes a technical fact; every correct point from the earlier version survives.
* **Analogy:** the first section still has a `callout tip` with the day's main analogy, ending with where it stops working.
* **Common mistakes** go in `callout warn` (for example `= NULL` instead of `IS NULL`).
* **Allowed inline HTML** in text: `<strong>`, `<em>`, `<code>` only. Allowed blocks: `p`, `ul.wl-points`, `ol.wl-steps`, `div.callout`.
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
| SQL | Interactive SQLite console with tabular result sets (`sqlrunner.js`) | Implemented on Phase 2 and on SQL try-it blocks in Phases 7, 8, 10, 11, 13, 26, 27, 28 (self-contained: `data-wl-sql=""` + `data-wl-db="empty"` + `data-wl-setup`) |
| Python | Python REPL/editor using Pyodide (`pyrunner.js`) | Implemented on Phase 1 and on Python try-it blocks |
| Web / Frontend (HTML, CSS, JS) | Live HTML/CSS/JS preview container | **Planned — not yet built** |
| Bash, Git, GitHub CLI, GitHub Actions | Browser terminal (`termrunner.js` on just-bash, plus `term-git.js` and `term-ci.js` plugins) | Implemented on Phases 3, 4, 5 (Section 5.4) |
| dbt / Jinja | Real `jinja2` inside the Python runner | Implemented on Phase 10 day 5 |
| Docker, Kubernetes, Terraform, Kafka, GitHub Actions, cloud CLIs | Mock CLI terminals (terminal runner plugins) | Implemented on Phases 15, 17–22, 28 (Section 5.6) |
| Airflow | Stand-in `airflow` package inside the Python runner | Implemented on Phase 14 (Section 5.6) |
| PySpark / Databricks | No in-browser Spark. Python simulations clearly labelled "simulation", or SQL consoles where the idea is SQL | Interim rule (Phases 9, 11–13). Planned: tested notebooks + "Open in Databricks" link |

Rules:
* A page must never present a runner in a different language from the lesson topic (for example, no Python shell wrapping SQL in a SQL lesson).
* Only blocks that have been **tested to pass** in the target engine are made runnable.
* Runners share one look (`.wl-run` from `pyrunner.css`) and one set of keyboard rules: Ctrl/⌘+Enter runs; Esc then Tab leaves the editor; Reset, Copy and Expand buttons are always present.

### 5.1 SQL runner (`assets/js/sqlrunner.js`, `assets/css/sqlrunner.css`)
* **Engine:** SQLite via sql.js 1.10.3 (WebAssembly) from `cdn.jsdelivr.net`, running inside a Blob Web Worker.
* **Markup:**
  * `<div class="code-block" data-wl-sql="">` makes a block runnable. The runner only enhances `.code-block[data-wl-sql]`; a block without the attribute stays static.
  * `data-wl-db="empty"` starts from an empty database (for examples that create their own tables).
  * `data-wl-setup="..."` adds extra setup SQL that runs before the learner's code.
* **Sample database:** `window.WL_SQL_SEED` from `assets/data/sql-seed-<phase>.js` (Phase 2: `sql-seed-phase02.js`, 15 tables: customers, orders, order_items, products, employees, departments, sales, users, raw_* tables and others).
* **Fresh run:** every run starts from a fresh copy of the database, so learners cannot break anything.
* **Output:**
  * Each statement gets a numbered result table, showing up to 200 rows, with a row count.
  * NULLs are shown distinctly.
  * Statements that change data show "✓ Done · N rows changed".
  * Errors name the failing statement.
* **Tables browser:** lists each table with its columns and row count; selecting a name previews 10 rows.
* **Time limit:** 10 seconds per run; the worker is stopped after that.
* **Read-only exceptions:** PostgreSQL-only features (`MATERIALIZED VIEW`, `CREATE OR REPLACE`, `TRUNCATE`, `DATE_TRUNC`, `::` casts, `ILIKE`, `INTERVAL`, stored procedures) stay read-only with a note.
* **Page includes:** `pyrunner.css` + `sqlrunner.css`; scripts after `app.js`: `sql-seed-<phase>.js` (if used) then `sqlrunner.js`. `pyrunner.css` must stay on every page with a SQL console (it holds the shared `.wl-run` styles). Do not load `pyrunner.js` on pages with no `data-wl-run` block.
* **SQLite caveats to design around:** `ALTER TABLE ... ADD COLUMN` cannot use a non-constant default (for example `CURRENT_TIMESTAMP`); `RIGHT`/`FULL JOIN` need SQLite 3.39+; a SELECT that returns no rows shows no result table, so say "returns no rows" in Try next.

### 5.2 Python runner (`assets/js/pyrunner.js`, `assets/css/pyrunner.css`)
* **Engine:** Pyodide 0.26.4 (`https://cdn.jsdelivr.net/pyodide/v0.26.4/full/`) in a Blob Web Worker; 60-second limit.
* **Opt-in:** if any `.code-block[data-wl-run]` exists on a page, only marked blocks are runnable. Phase 1 uses label-based detection (python, hint, starter hint).
* **Built-in sample files:** `data/transactions.csv`, `sales.csv`, `north/south/west.csv`, `config/pipeline.json`, `cleaner.py`.
* **Packages:** loaded only from the snippet's `import` lines (`loadPackagesFromImports`). If a library is used indirectly, import it explicitly (for example `import fastparquet` for `pandas.to_parquet`). Available in 0.26.4: numpy 1.26.4, pandas 2.2.0, matplotlib 3.5.2, fastparquet 2024.2.0, jinja2 3.1.3, markupsafe 2.1.5, sqlite3. Not available: polars, openpyxl, pyarrow, xlsxwriter (use a labelled simulation instead).
* **Images and files (v4):** `MPLBACKEND=Agg` is set; images saved by the snippet (for example `plt.savefig`) are shown inline, and binary output files are listed with their size.
* **Syntax templates on Python pages:** label them `syntax · python` (not `python · syntax`). Any label starting with `python` becomes runnable on label-based pages, and a template with placeholders must not be runnable.
* **Try-it label on Phase 1:** `python · try_it.py` (label-based, no `data-wl-run`). Adding `data-wl-run` to one block on a Phase 1 page would switch the page to opt-in mode and turn off all other runnable blocks.
* **Project days** (for example Phase 1 Day 14): the project files are the runnable blocks; no separate try-it block is needed.

### 5.3 Web preview runner (to build)
* Planned: an editable HTML/CSS/JS panel with a sandboxed `<iframe>` preview (`sandbox="allow-scripts"`), live refresh and console output capture.
* Until it is built, web lessons must not use a Python runner.

### 5.7 Step-by-step visualizer (v18)
A learner can watch a code example run one line at a time, like a video, without installing or running anything. A "Watch it run, line by line" button appears under each recorded example; the panel highlights the running line and shows the variables, the output so far (or the result table for SQL) and one plain sentence about what just happened. Controls: Play/Pause, Back, Next, a step slider, speed, and the left/right arrow keys.

* **How it works:** recordings are made at authoring time, not in the browser. `tools/build_viz.py` runs each complete Python example under `tools/viz/py_tracer.py` (every line, the call stack, local and main-program variables, printed output) and runs each SQL console statement by statement in SQLite (result rows or rows affected). It writes `day-NN.viz.js` beside the lesson and adds two `<script>` tags to the page head. `assets/js/wlviz.js` matches a recording to its code block by a hash of the code, so lesson markup does not change.
* **Rebuild after any change to example code:** `python3 tools/build_viz.py --python <python with numpy and pandas> [phase-folder ...]`. A stale recording simply stops matching and its button disappears; it never shows wrong steps for changed code.
* **What is recorded:** Phase 1 runnable examples, every `data-wl-run` block, `solution · python` blocks and multi-statement `data-wl-sql` consoles (not Unity Catalog mode). A recording keeps at most 120 steps and says so when the program continues.
* **What is skipped, by design:** code that needs input, a missing library, a cluster or a network (Spark, Airflow, cloud SDKs), programs longer than 1,500 steps, and single-statement SQL. Terminal sandboxes (Bash, Git, Docker, kubectl, Terraform, Kafka, cloud CLIs) are not recorded yet.
* **Accessibility:** the step sentence is an `aria-live` region; all controls are buttons with labels; nothing plays until the learner presses Play.

### 5.4 Terminal runner (`assets/js/termrunner.js`, `assets/css/termrunner.css`)
* **Engine:** just-bash 3.6.5 vendored at `assets/vendor/just-bash-3.6.5.iife.js` (no CDN); `term-ci.js` also needs `assets/vendor/js-yaml-4.min.js`.
* **Markup:** `<div class="code-block" data-wl-term="bash">` with `data-wl-seed="linux"` (sample Linux file system) or `"none"`, and optional `data-wl-files` (JSON of extra files).
* **Plugins:** `term-git.js` (in-memory git, teammate commits, SVG commit graph panel); `term-ci.js` (`gh` pull requests and branch protection, `act` workflow runner, `wf-check`, simulated pip/flake8/pytest, job graph panel). Linux mocks: ps, kill, free, df, systemctl, apt, journalctl, crontab, cron-next, curl (mock API), ss, nc, ping, bc; `help-sim` lists them.
* **Page includes:** `pyrunner.css` + `termrunner.css`; scripts after `app.js`: vendor libs, `termrunner.js`, then plugins.
* **Testing:** just-bash fails inside a jsdom realm; load it in the Node realm and assign `window.WLBashLib` before page scripts run.

### 5.5 Sandbox fidelity rules (from the v14 Phase 6–13 recheck)
* **Every Try next claim is tested.** Run each suggested change and quote the real result (counts, values, errors). Never write "observe how it changes" without saying what changes.
* **No dead knobs.** Every configuration variable named in the intro or Try next must change the output.
* **Label simulations honestly.** Say what the stand-in is (for example "sqlite3 stands in for spark.sql") and never claim it is "the same logic" or "faithful" to the real engine.
* **Model the real rules.** For example: Unity Catalog needs USE CATALOG + USE SCHEMA + SELECT; workspace folder ACLs are not Unity Catalog; Delta MERGE writes the log and change feed; SDP expectations have warn, drop and fail actions; autoscaling has a startup delay.
* **Portable SQL.** Use patterns that also run on Databricks SQL (for example `ROW_NUMBER()` for dedup, `NOT EXISTS` for anti-joins); never rely on SQLite-only quirks such as grouping by non-aggregated columns.
* **Deterministic output.** Seed random numbers and use fixed dates; use `datetime.now(timezone.utc)`, never `utcnow()`.
* **Current product names.** Lakeflow Spark Declarative Pipelines (not Delta Live Tables / DLT), Jobs (not Workflows), and the current UI path (Jobs & Pipelines → Create → ETL pipeline).
* **Guard empty and failure paths.** A simulation must not crash on zero rows or a skipped step; show the skipped or failed state instead.


### 5.6 Engine plugins and modes (v16)
All terminal plugins register with `WLTerm.register(fn)`, set `WLTerm.ENGINE_LABEL[engine]` / `WLTerm.ENGINE_PILL[engine]`, and load after `termrunner.js?v=2` and `assets/vendor/js-yaml-4.min.js`. Use `data-wl-seed="none"`; put lab files in `data-wl-files`.

| Engine (`data-wl-term`) | Plugin | Commands | Used in |
| --- | --- | --- | --- |
| `docker` | `term-docker.js?v=1` | docker run/ps/logs/exec/build/images/network/volume, compose, `docker-compose` | Phase 17 |
| `kubectl` | `term-k8s.js?v=1` | kubectl get/describe/apply/scale/rollout/patch pvc, helm | Phase 18 |
| `terraform` | `term-tf.js?v=1` | init, fmt, validate, plan, apply, state, output, destroy, workspace, modules | Phase 19 |
| `kafka` | `term-kafka.js?v=1` | kafka-topics, kafka-console-producer/consumer, kafka-consumer-groups, kafka-configs | Phase 15 |
| `act` | `term-git.js?v=1` + `term-ci.js?v=1` | act, wf-check, gh, simulated pip/flake8/pytest | Phases 4, 20 |
| `aws`, `az`, `gcloud` | `term-cloud.js?v=1` | aws (s3, iam, sts, ...), az, gcloud, bq | Phases 21, 22, 28 |

* **Airflow stand-in (Python):** `pyrunner.js` loads `assets/py/airflow-shim.json` on its own when a block or one of its `.py` files has `from airflow` or `import airflow`. Real DAG code then runs: operators, `>>`, TaskGroup, XCom, branching, trigger rules and a `dag.test()` style run log. Label the block with the DAG file name (for example `python · dags/etl_daily_sales.py`).
* **Unity Catalog SQL mode:** add `data-wl-mode="uc"` to a SQL console (the worker loads `assets/js/sql-uc.js?v=1`). It supports three-level names, USE CATALOG/SCHEMA, GRANT/REVOKE/SHOW GRANTS with inheritance (catalog > schema > table, no DENY), row filters, column masks, tags, and `SET wl.user = '<user>'` to act as another user (sandbox-only). The seed database is not loaded in this mode.
* **Companion SQL consoles:** where a Python simulation builds a sqlite3 database, a `sql · try it` console after it (`data-wl-db="empty"` + `data-wl-setup`) lets the learner query the same tables directly.
* **Expected errors:** a sandbox may end on a deliberate error (for example a privilege check or `prevent_destroy`) when the lesson says so; the script must still run to the end.
* **Known simulator limits:** `kubectl create deployment` is not implemented (use `apply -f`); first `kubectl apply` prints `configured`; files written inside `act` steps do not stay after the run; `az storage container` is not simulated (use `az storage fs`); cloud CLIs need `aws configure`, `az login` or `gcloud auth login` first.
* **Playground:** `playground.html` has Python, SQL (SQLite on the sample database) and Bash; the Bash pane has a sandbox picker (bash, git, docker, kubectl, terraform, kafka, aws, az, gcloud), and every sandbox loads all plugins.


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
| `app.js` | v=14 |
| `curricula.js` | v=12 |
| `pyrunner.js` / `pyrunner.css` | v=4 |
| `sqlrunner.js` | v=2 |
| `sqlrunner.css` | v=1 |
| `sql-seed-phase02.js` | v=1 |
| `termrunner.js` / `termrunner.css` | v=2 |
| `term-git.js` / `term-ci.js` | v=1 |

* **Search:** after any content change, run `tools/build_search_index.py` and bump `SEARCH_INDEX_V` in `app.js` (now `'2026-12-28b'`).
* **Backups:** before any bulk change, copy affected pages and assets to `_archive/_backup_2026-12-26/<version>_<purpose>/` (`_archive/` is never published) (for example `v10_before_style`, `v11_before_sql`). Generated JSON is kept alongside (for example `v10_gen_json`).
* **CSS:** new rules are appended to `main.css` as a labelled block (`/* ── vX.Y: purpose ── */`).
* **Folder layout (v17):** lessons live in `curricula/<track>/phase-XX_Topic/` and link to shared code with `../../../assets/...` and to root pages with `../../../index.html`. Each curriculum in `curricula.js` has a `path`; build links with `WL.phaseDir(p)` and `WL.rootFromPhase(p)`, never a hard-coded `../`. Lessons used by two or more tracks go in `shared/modules/`. Run `python3 tools/check_links.py` after any move or new page. Full layout: `docs/README.md`.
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
* [ ] Every runnable block executes without error in its real engine (sql.js for SQL, Pyodide or CPython for Python, just-bash for terminals). SELECTs return rows where expected.
* [ ] Every Try next suggestion re-run and its stated result confirmed (Section 5.5).
* [ ] jsdom runner counts match the page source (`data-wl-run`, `data-wl-sql`, `data-wl-term`), 0 unenhanced blocks, and a negative control (injected error) is caught by the harness.
* [ ] Every original table and syntax block in Theory is still present.
* [ ] Quiz questions, options and correct flags are identical to the backup, unless a change was requested.
* [ ] No generation artifacts (`[[KEEP`, literal `\n`, `\"`, ```` ``` ````) in visible text.
* [ ] Theory voice: every section opens with a relatable scenario or analogy, uses required `ul.wl-points` bullets with `<strong>` leads, and keeps every original fact (no word caps); at least one syntax template per day where the topic has syntax; tables for every operator set or comparison.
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
| 27 Dec 2026 (v13) | Section 3 theory standard applied: 5–7 sections per day (icon heading, one-line intro, `<lang> · syntax` templates, `ul.wl-points`, reference tables, analogy and warn callouts); every original theory table, `pre` and `details` kept verbatim; existing Key terms kept last. 578 syntax templates (12 conceptual days have none); longest paragraph 35 words (was 88). Try-it on the 30 SQL-topic days replaced by tested SQL consoles (sql.js: 0 errors, 124 SELECTs, 1 empty); `pyrunner.js` removed from 24 pages left with no Python. "Try next" added to all 209 try-its; the other 179 Python simulations already say "simulation". 15 interview questions added (all days now have 3). 234 technical corrections applied after a two-step AI review (reviewer + strict adjudication; originals untouched). Checks: 0 JS errors, all tabs activate, 196 Python + 30 SQL runners (226, same as before), quiz and other panes unchanged, original code examples unchanged. Backup `v13_before_p03_28` | Phases 3–28 (209 days) |
| 27 Dec 2026 (v14) | Engine refactor and sandbox fidelity pass. New terminal runner (`termrunner.js` v2 + `term-git.js`, `term-ci.js`, vendored just-bash and js-yaml): Phases 3, 4, 5 now use real Bash, Git, gh and act terminals instead of Python simulations. `pyrunner` v4 (inline images, binary file listing). Phase 6 days 1, 2, 3, 5, 7, 10 use real NumPy/pandas/Matplotlib/fastparquet; Phase 7 pandas examples and Phase 8 day 5 became SQL consoles. Phases 9–13 rechecked: simulations rewritten where they were wrong (for example Delta optimistic concurrency, real Jinja2 compile in Phase 10 day 5, Spark watermarks and salting, Unity Catalog privilege chain, MERGE with log and change feed, SDP expectation actions, autoscaling with startup delay); Phase 11 days 3 and 5 became SQL consoles; every Try next claim re-tested; Delta Live Tables / Workflows names replaced. Added Sections 5.4 and 5.5. Checks: jsdom 0 errors on Phases 3–13, runner counts match source (Phases 9–13: 33 Python + 9 SQL), quizzes unchanged. Backups `v14_before_engines`, `v14_before_p06_13` | Phases 3–13 |
| 27 Dec 2026 (v15) | Theory voice changed to conversational and analogy-first across all 28 phases: word caps on intros, bullets, paragraphs and callouts removed; bullets remain required; step-by-step `ol.wl-steps` for processes; code, syntax templates, tables and Key terms locked during the rewrite |
| 28 Dec 2026 (v16) | Phases 14–28 validated and given matching sandboxes. 145 legacy code headers converted and syntax fixes made in Learn-tab examples. New plugins: Docker (Ph17), kubectl/helm (Ph18), Terraform (Ph19), Kafka (Ph15), aws/az/gcloud/bq (Ph21, 22, 28), and act on Ph20 days 1, 2, 4, 6. Airflow stand-in for real DAG code in Ph14. Companion SQL consoles after the sqlite3 simulations. Unity Catalog mode (`sql-uc.js`) on all 8 Ph25 pages. Playground SQL and Bash panes. Added Section 5.6. Checks: all terminal blocks in Ph15, 17–22, 28 exit 0 in the Node harness; 47 SQL consoles run in sqlite3; 8 UC consoles run in sql.js; 8 Ph14 DAG blocks run with the shim under CPython. Backups `v16_before_p14_28_sandbox`, `v16_before_p20_act`, `v16_before_playground` | Phases 14–28, playground |
| 28 Dec 2026 (v17) | Repository reorganised for three tracks: 28 phase folders moved to `curricula/cloud-data-engineer/` (names and progress keys unchanged), seed to `assets/data/`, docs, handoffs, reviews and design system to `docs/`, backups to `_archive/`; empty `curricula/full-stack-developer/`, `curricula/cybersecurity/` and `shared/modules/` with READMEs. `curricula.js` gains a `path` per track and `WL.phaseDir` / `WL.folderPath` / `WL.rootFromPhase`; `app.js` and `index.html` build links from them. New `tools/migrate_layout.py` and `tools/check_links.py`; search index scans `curricula/*/phase-*`. 1924 lesson links and 13 seed references rewritten; 0 broken links. `app.js` v=14, `curricula.js` v=12, `SEARCH_INDEX_V` `'2026-12-28b'`. Snapshot `_archive/pre_restructure_2026-12-28` | Site-wide |
| 30 Dec 2026 (v18) | Beginner load standard added (Section 11) after a size and prerequisite audit of all 235 Cloud Data Engineer lessons (median 4,000 words a day, 2 hint blocks, 0 solution blocks, tools named before they are taught). Pilot on Phase 1 Day 1, Phase 9 Day 6 and Phase 18 Day 1, awaiting review. Rollout, phase reorder and core path not yet applied | Standard; 3 pilot lessons |
| 30 Dec 2026 (v18b) | Cloud Data Engineer reordered into 7 stages so no phase depends on a later one: Shell after Linux; dbt after Data Warehousing; Lakehouse after PySpark; Docker before Airflow; Data Quality and Governance after Databricks and the pipeline tools; Kubernetes after the clouds. Core path (193 days, one cloud chosen on the roadmap) and electives (42 days: Snowflake, Flink, Kubernetes, the other two clouds). `curricula.js` gains `optional`, `choice`, `choices` and `WL.isCore` / `WL.coreDays` / `WL.choice`; previous/next on the core path skip electives; roadmap, sidebar, home and lesson header show Core / Elective and core-path progress. Progress keys and folders unchanged. 157 page titles renumbered. `app.js` v=16, `curricula.js` v=14, `main.css` v=13, `SEARCH_INDEX_V` `'2026-12-30a'`. Checks: 0 script errors on roadmap, home and 7 sample pages; saved progress kept; 0 broken Cloud Data Engineer links. Snapshot `_archive/v18_before_reorder` | Cloud Data Engineer roadmap, site-wide assets |
| 30 Dec 2026 (v18c) | Section 11 rolled out to all 235 Cloud Data Engineer lessons (`tools/check_beginner_standard.py`: 235 checked, 0 failing): Before-you-start box, recap, repetition merged, optional depth collapsed, notes for tools taught later, a hint on every exercise and a solution on the first two. End-to-End Projects stubs written out (Practice, Summary, Mistakes, Interview, code examples, cheat sheets on Days 10–18; Mistakes and Interview on Days 1–9). 50 lessons had faulty or inconsistent code corrected (listed with reasons in `tools/beginner_standard_code_fixes.json`); other fixes include wrong printed outputs, wrong Try-next claims and escaped tags shown as text. Spark Days 4–6 gained an on-topic example and exercise. 28 phase overview pages corrected. Step-by-step visualizer added (Section 5.7): 274 Python and 99 SQL recordings on 209 lessons. Quizzes unchanged. `app.js` v=17, `SEARCH_INDEX_V` `'2026-12-30b'`. Snapshot `_archive/v18_before_rollout` | All Cloud Data Engineer lessons and overview pages |
| 30 Dec 2026 (v19, pilot) | Full Stack: beginner standard (Section 11) applied to all 42 Common Foundation lessons (`tools/foundation_beginner/`): time budget, Before-you-start, recap, plain-words boxes, optional depth collapsed, three visible exercises with hints and two solutions; new `start-here.html` computer basics page; one Day 2 hint corrected. DSA phase (`phase-00_DSA`) opened with Days 1–3 of 72, built from `content/` by `tools/lesson_builder/build.py`, **awaiting review**. Daily time is 2 hours per the Standard Requirement (the Full Stack program document says 4). Search now indexes `shared/modules/`; `check_beginner_standard.py` gains `--track`. `app.js` v=18, `curricula.js` v=15, `SEARCH_INDEX_V` `'2026-12-30c'`. Quizzes unchanged. Backup `_archive/v19_before_fs_beginner` | Full Stack Common Foundation, DSA pilot |
| 30 Dec 2026 (v19b) | Reviewed quiz correction (approved): Common Foundation Day 32 Q5 now marks C and Day 39 Q5 marks B; both marked answers contradicted their explanations (`tools/quiz_fixes.json`). DSA Days 4–8 added (Module 0.1 complete, 8 of 72), awaiting subject expert review. `app.js` v=19, `curricula.js` v=16, `SEARCH_INDEX_V` `'2026-12-30d'` | Quiz keys, DSA |
| 30 Dec 2026 (v19c) | DSA Days 9–15 added (Module 0.2 Arrays and Strings; 15 of 72), awaiting subject expert review. `app.js` v=20, `curricula.js` v=17, `SEARCH_INDEX_V` `'2026-12-30e'` | DSA |
| 30 Dec 2026 (v19d) | DSA Days 16–22 added (Module 0.3 Searching and Sorting, with the V1 visualizer build as optional stretch steps on Days 19–22; 22 of 72), awaiting subject expert review. `app.js` v=21, `curricula.js` v=18, `SEARCH_INDEX_V` `'2026-12-30f'` | DSA |
| 30 Dec 2026 (v19e) | DSA Days 23–29 added (Module 0.4 Hashing and Days 26–29 of Module 0.5; 29 of 72), awaiting subject expert review. `app.js` v=22, `curricula.js` v=19, `SEARCH_INDEX_V` `'2026-12-30g'` | DSA |
| 30 Dec 2026 (v19f) | DSA Days 30–36 added (Module 0.5 complete and Days 34–36 of Module 0.6; 36 of 72), awaiting subject expert review. "Stack using queues" moved from Day 30 to Day 33, after queues are taught. `app.js` v=23, `curricula.js` v=20, `SEARCH_INDEX_V` `'2026-12-30h'` | DSA |
| 30 Dec 2026 (v19g) | DSA Days 37–43 added (Module 0.6 Trees, BSTs, Heaps and Tries complete; 43 of 72), awaiting subject expert review. `app.js` v=24, `curricula.js` v=21, `SEARCH_INDEX_V` `'2026-12-30i'` | DSA |
| 30 Dec 2026 (v19h) | DSA Days 44–50 added (Module 0.7 complete and Days 47–50 of Module 0.8 Graphs, with the V2 visualizer build as optional stretch steps on Days 48–49; 50 of 72), awaiting subject expert review. `app.js` v=25, `curricula.js` v=22, `SEARCH_INDEX_V` `'2026-12-30j'` | DSA |
| 30 Dec 2026 (v19i) | DSA Days 51–57 added (Module 0.8 Graphs complete and Days 55–57 of Module 0.9; V2 steps as optional stretch on Days 52–54; 57 of 72), awaiting subject expert review. `app.js` v=26, `curricula.js` v=23, `SEARCH_INDEX_V` `'2026-12-30k'` | DSA |
| 30 Dec 2026 (v19j) | DSA Days 58–65 added (Module 0.9 Algorithm Design Paradigms complete; 65 of 72), awaiting subject expert review. `app.js` v=27, `curricula.js` v=24, `SEARCH_INDEX_V` `'2026-12-30l'` | DSA |
| 30 Dec 2026 (v19k) | DSA Days 66–72 added; the DSA phase is complete (72 of 72), with a Resources tab on Day 72. The builder gained an optional `resources` pane. Awaiting subject expert review. `app.js` v=28, `curricula.js` v=25, `SEARCH_INDEX_V` `'2026-12-30m'` | DSA |

### Pending (to bring other phases up to this standard)
* Optional: make existing SQL worked examples in Phases 7–28 runnable where SQLite supports them (only the try-it blocks were converted in v13).
* Build the Web preview runner (Section 5.3).
* Convert or adapt the PostgreSQL-only examples to SQLite-runnable versions where useful.
* Real-browser check of the sqlite3, pandas and numpy Python snippets.
* Subject-matter review of the AI-assisted Phase 1 theory text (v12) and Phases 3–28 theory text (v13).
* Real-browser check of the v16 sandboxes, the Airflow shim in Pyodide, the UC SQL mode and the playground panes (so far tested only in Node and CPython harnesses).
* Optional: Phase 24 MERGE/Delta consoles; Phase 10 Jinja compile mode.
* Phases 9, 11–13: tested PySpark notebooks with "Open in Databricks" links (decision pending).
* Optional: convert the remaining sqlite3-in-Python wrappers (Phase 9 days 2, 3, 5; Phase 10 day 3; Phase 12 days 3–10) to SQL consoles, or keep them labelled.
* Pages that keep a Python runner must still contain at least one `data-wl-run` block; otherwise remove `pyrunner.js` (label mode would make `python · syntax` templates runnable).
* Shared glossary page built from the Key terms blocks.
* Visualizer recordings for the terminal sandboxes (Section 5.7).
* Solutions for tools that cannot run in the authoring environment (cloud CLIs, dbt, Kafka, Databricks, Snowflake, Flink, kubectl, real Terraform and Airflow) mirror the worked examples and still need one run on the real tool.

---

## 11. Beginner load standard (v18)

Purpose: a learner who is new to the technology finishes one day in about two hours, always knows what is essential, and never meets a tool that has not been explained. **Nothing is deleted** to reach these targets: material is merged where it repeats, collapsed where it is optional, or labelled.

### 11.1 Two-hour day
| Tab | Budget | Size target |
| --- | --- | --- |
| Learn | 45 min | 1,800–2,200 words visible without opening a collapsed block |
| Practice | 45 min | 3 visible exercises (Section 11.5) |
| Quick revision | 10 min | unchanged |
| Test yourself | 15 min | 5–8 quiz questions |

* Show the budget in a `.wl-daybudget` line directly under the hook: `Today: about 2 hours · Learn 45 min · Practice 45 min · Quick revision 10 min · Test yourself 15 min`.
* The hook's `.wl-readtime` keeps its meaning (time to read the hook and objectives only).

### 11.2 Before you start and recap
* Every day opens the Objectives pane with a `.wl-before` box titled "Before you start": 2–4 bullets naming what the learner must already know, each linked to the earlier lesson. Day 1 of a track says "Nothing. This is the starting point."
* Day 1 of a phase also names the earlier phases it builds on.
* Days 2 and later start the Theory pane with one `.wl-recap` sentence: "Yesterday: …".

### 11.3 Say it once
* In a theory section, when the intro, the `ol.wl-steps` list and the `ul.wl-points` list state the same facts, keep the clearest form and merge any unique detail into it. Do not restate steps as bullets.
* Every original fact, table, syntax template and code block must still be present after the merge (Section 9).

### 11.4 Must know and go deeper
* Keep 3–4 core concept sections open. Wrap internals, edge cases, history and extra reference tables in `<div class="advanced">` (`app.js` renders it as a collapsed "Go deeper (optional)" block). Use `data-label` to name the block, for example `data-label="Go deeper: how the REPL evaluates a line (optional)"`.
* Never put inside an `advanced` block something a quiz question, an exercise or a later lesson depends on.
* **No unexplained tool.** A tool taught in a later phase may appear only inside a `.wl-later` note ("You will meet this later") that explains it in one plain sentence. In examples, prefer tools the learner has already used.

### 11.5 Practice with a safety net
* Order: one guided exercise that follows the worked example, then two independent ones. Further exercises stay in `details.wl-more`.
* Every exercise has a `<div class="hint">`. The first two exercises also have a `<div class="solution">` with the answer and a short "Why".
* Exercises and assignments on the first three days of a phase use only what that phase has taught so far.
* The assignments block is titled "Optional stretch assignments".

### 11.6 Right-sized testing
* 5–8 quiz questions a day (all 235 Cloud Data Engineer days already meet this; quizzes are not changed, per principle 9).
* In the first three stages of a track, the Interview pane starts with a `.wl-later` note: "Interview practice. Come back to these when you start applying for jobs."

### 11.7 Core path and electives
* Every phase is either core or elective (`optional: true` in `assets/js/curricula.js`). The core path alone must lead to a job-ready skill set.
* Cloud Data Engineer: one cloud of the learner's choice is core; the other two clouds, Snowflake, Flink and Kubernetes are electives.
* A group of phases where the learner picks one (the clouds) uses `choice: '<group>'` on each phase and a `choices` entry on the curriculum; the pick is stored in the browser and changed on the roadmap.
* Stage order for Cloud Data Engineer: Foundations → Core Data Skills → Big Data and Lakehouse → Pipelines and Streaming → Trustworthy Data → Cloud and DataOps → Job-Ready. A phase may only assume phases placed before it.
* A core lesson never depends on an elective phase.

### 11.8 Extra verification for this standard
* [ ] Learn tab is at most 2,200 words with collapsed blocks closed.
* [ ] `.wl-daybudget` and `.wl-before` are present; `.wl-recap` is present on days 2 and later.
* [ ] Every visible exercise has a hint; the first two have a solution.
* [ ] 5–8 quiz questions; the answers pane has the same count in the same order.
* [ ] With every collapsed block opened, each code block, table and exercise from the backup is still on the page.
* [ ] No tool from a later phase outside a `.wl-later` note.
