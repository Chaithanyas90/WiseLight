# WiseLight V19 handover (Full Stack): for a new chat

State as of 30 Dec 2026. Attach this file **and** the project zip to the new chat.

## 1. First message to paste in the new chat
> Unzip the attached WiseLight project. Read `docs/handoffs/V19_Handoff.md`, then
> `Requirement_Markdown_Files/Standard_Requirement.md`, then `docs/Course_Authoring_Skills.md`.
> Continue from the handover: pilot the MS SQL Server phase, Days 1-3, and stop for my review.

Change the last sentence if you want something else, for example "fix the open content issues in section 6".

## 2. The goal
Original request: create the Data Structures and Algorithms (DSA) content, make the Common Foundation
understandable to someone who has never coded, then create all remaining Java Full Stack phases, with an
enterprise-level folder structure.

The binding rules are in `Standard_Requirement.md`. Where the program document
(`Requirement_Markdown_Files/Full Stack Program v7.md`) disagrees, the standard was followed
(notably 2 hours a day, not 4).

The standard says to **pilot 2-5 lessons, get a review, then roll out** (section 6.2).
The owner has been approving work in batches of 7-8 days.

## 3. What is done
| Item | State |
| --- | --- |
| Common Foundation, 42 lessons | Beginner standard applied; `start-here.html` computer basics page added |
| DSA phase | **72 of 72 days**, in `shared/modules/full-stack/phase-00_DSA/` |
| Quiz fixes (approved by the owner) | Day 32 Q5 and Day 39 Q5, recorded in `tools/quiz_fixes.json` |
| Expert review | **None yet.** Required before release (standard section 8) |

## 4. What remains: Java Full Stack, 105 days
| Phase | Key in `curricula.js` | Days | Where it goes |
| --- | --- | --- | --- |
| 2 MS SQL Server | `fs-p02-sqlserver` | 20 | `shared/modules/full-stack/phase-02_SQL_Server` |
| 3 Java, JVM, Spring Boot | `fs-java-p03-backend` | 41 | `curricula/full-stack-developer/java-full-stack/` |
| 4 Angular | `fs-p04-angular` | 24 | `shared/modules/full-stack/` |
| 5 Integration and DevOps | `fs-java-p05-devops` | 8 | Java track folder |
| 6 Capstone: Job Portal | `fs-java-p06-capstone` | 10 | Java track folder |
| 7 Career Preparation | `fs-java-p07-career` | 2 | Java track folder |

Folder names are suggestions. Once released, a folder name and key never change. `shared/` is for lessons used by two
or more tracks. Day topics are in the program document, under PHASE 2 to PHASE 7.

## 5. How the project is built
```
content/<area>/<phase>/phase.yaml    phase facts, summary, outcomes, prerequisites, every day title
content/<area>/<phase>/day-NN.yaml   one lesson (source of truth; never edit the built HTML)
tools/lesson_builder/build.py        YAML -> HTML; runs every JavaScript example with Node
tools/foundation_beginner/           BRIEF.md, specs/, apply.py (rebuilds the 42 foundation pages)
tools/check_beginner_standard.py     lesson standard check (use --track for Full Stack)
tools/browser_check.js               real-browser check (Node + Playwright)
```
Needs: Node, Python 3 with `pyyaml` and `beautifulsoup4`, and Playwright with Chromium for the browser check.

`apply.py` reads the untouched originals in `_archive/v19_before_fs_beginner/`. **Keep that folder.** Do not edit
foundation HTML directly: change a spec or `apply.py` and re-run, or the edit is lost.

### Writing a lesson
Copy the shape of `content/full-stack/phase-00_DSA/day-01.yaml`. Keys:

- `day, title, subtitle, module, hook, bigidea`
- `before` (list of `{text, href}`), `recap` (day 2 onward), `objectives` (exactly 4)
- `sections` (4-6: `heading, body`, optional `deeper {label, body}`), `terms`
- `diagram` (3-4 nodes; `kind` is src, proc, store, out or bad), `check {q, a}`
- `examples` (`title, why, steps, code`)
- `tryit` (`title, intro, code, next` with `do`, `replace` or `append`, `expect`)
- `practice` (exactly 3; the first two need `solution` and `why`; `solution_lang: text` for non-code)
- `more, assignments, quiz` (5-8; `answer` is 0-3), `interview` (3), `mistakes, summary, cheatsheet`
- `flashcards` (8-12), `resources` (last day of a phase only)

Body text supports paragraphs, `- ` bullets, `1. ` steps, `| a | b |` tables, fenced code, `TIP:`, `INFO:`, `WARN:`
and `LATER:`.

The builder stops on a JavaScript error or a wrong "Try next" `expect`. It **cannot** judge explanations. After
building, read the printed outputs against what the text claims; that caught real mistakes.

### Build and check, run from the site root
```bash
python3 tools/lesson_builder/build.py content/full-stack/phase-00_DSA
python3 tools/foundation_beginner/apply.py
python3 tools/check_beginner_standard.py --track shared/modules/full-stack --backup _archive/v19_before_fs_beginner/shared/modules/full-stack
python3 tools/build_search_index.py
python3 tools/check_links.py
node tools/browser_check.js
```

For each release also:
1. Set `folder` and `authored` for the phase in `assets/js/curricula.js` (the DSA entry appears in three tracks).
2. Change `SEARCH_INDEX_V` in `assets/js/app.js`, then re-index.
3. Raise `?v=` for every changed shared file on every page, **and** in the version table in `build.py` and in `apply.py`.
   Current: `main.css` 13, `app.js` 28, `curricula.js` 25, `webrunner.js` 2, `SEARCH_INDEX_V` `2026-12-30m`.
4. Add a row to the change log in `docs/Course_Authoring_Skills.md`.
5. Back up into `_archive/` before any bulk change.

`check_links.py` reports **94** "broken" links that were there before this work. The ones sampled are file names
inside code examples. The number should stay 94.

## 6. Open issues

### Before building more phases
- The builder only runs JavaScript. SQL and Java lessons need their own run-and-verify step and runner markup
  (`data-wl-sql` with `sqlrunner.js`; see `Course_Authoring_Skills.md` section 5).
- Java 21 (`javac`) was available in the last container. SQL Server was not installed. The Docker daemon was not
  running and starting it was not tried. The site's browser SQL console is SQLite, not T-SQL. If T-SQL cannot be run,
  list those examples as "not executed" for the expert.
- `browser_check.js` expects a code runner on every lesson. Java or Angular lessons may need that rule changed.

### Common Foundation content, found and not fixed
- Exercises on Days 1 and 3-12 need JavaScript before it is taught on Day 13 (notes added only).
- Day 41: the lesson gives `Expense.id` as a string; the lab's `Store<T extends { id: number }>` needs a number.
- Day 29: mentions a "postcode box from Day 4" that is not there; a lab step (removing the backslash from `\.$`)
  changes nothing.
- Day 31 says Live Server is from Day 1. Day 12 refers to a "bundle file from Day 11" that Day 11 does not name.
- Day 27 Exercise 4: the expected count is right only on the first run in a tab. Day 19 quiz: awkward "once at once".
- Labs on Days 32, 34 and 37 may fail on TypeScript 6 (from memory, not tested).
- Some text collapsed to meet the word limit is used by labs (for example Day 4 input types, Day 28 setup).

### Decisions for the owner
- Visualizer builds V1 (DSA Days 19-22) and V2 (Days 48-54) are "required" in the program document but are listed
  as optional stretch work.
- DSA Days 63-65 (and Day 54) are dense for a 2-hour day. Several advanced topics are explained without runnable code.

### Testing
- A test that loads a page wide and then shrinks it occasionally showed sideways scrolling (foundation Days 1 and 6,
  DSA Day 38). Not reproducible on demand; cause unknown. All 114 lessons fit when loaded at phone width.
- The five resource links on DSA Day 72 were not opened.
- Practice Exercise 3 has a hint but no solution by design, so it was not run.
