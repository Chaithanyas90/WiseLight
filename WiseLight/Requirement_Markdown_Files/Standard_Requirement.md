# WiseLight Standard Requirement

**Applies to:** every lesson, phase and curriculum created or changed from now on, in every track (Cloud Data Engineer, Full Stack, Cybersecurity and any future track).
**Status:** mandatory. Content that does not meet this document is not released.
**Version:** 1.0, 30 Dec 2026.

This is the short, binding list of requirements. The detailed markup, class names and worked conventions are in `docs/Course_Authoring_Skills.md`; section numbers in brackets point there. Where the two differ, fix the difference and record it in the change log of that document.

Words used here: **must** is required; **should** is expected unless there is a stated reason; **may** is optional.

---

## 1. Who the content is for

1. The learner is a complete beginner to the technology being taught. Assume nothing that an earlier lesson in the same track has not taught.
2. Write like a friendly mentor: plain language, second person ("you"), short sentences. No dense textbook prose. [1]
3. Every new term must be explained the first time it appears.
4. Every concept must say what it is, how it works, and why the learner should care.
5. Never invent facts. Product names, commands, functions, flags, defaults and numbers must be real and current. If something cannot be confirmed, leave it out or say it is unconfirmed.

## 2. Curriculum and phase design

1. **Order follows dependency.** A phase may rely only on phases placed before it in `assets/js/curricula.js`. A lesson may rely only on earlier lessons.
2. **Core path and electives.** Every phase is marked core or elective (`optional: true`). The core path alone must lead to a job-ready skill set. A core lesson must never depend on an elective phase.
3. **Alternatives.** Where learners pick one of several equivalent phases (for example one cloud), use a choice group (`choice` and `choices`). Each alternative must stand alone and must not assume knowledge of the others.
4. **One source of truth.** Phase order, stage, day count and core/elective status come only from `assets/js/curricula.js`. Pages must not hard-code another phase's number; refer to a phase by name.
5. **Stable identity.** A phase's `key` and folder name never change after release, so saved learner progress keeps working.
6. **Shared lessons.** A lesson used by two or more tracks lives in `shared/modules/`. Never copy a lesson between tracks.
7. **Phase overview page.** Each phase has an `index.html` that states what the learner will be able to do, what they need first (by phase name), the correct list and count of days, and time per day.
8. **Phase shape.** A phase should end with a mini project that uses only what the phase and earlier phases taught.

## 3. Every daily lesson

### 3.1 Structure

1. Fourteen source panes in this order, shown to the learner as five tabs (Learn, Practice, Quick revision, Test yourself, Resources): `objectives, theory, visual, checkpoint, code, practice, assignments, quiz, answers, interview, mistakes, summary, cheatsheet, flashcards`. A project day may use `miniproject` in place of `practice`. [2]
2. No pane may contain placeholder or filler text. Every pane has real content specific to that day.

### 3.2 A two-hour day [11.1]

| Tab | Time | Requirement |
| --- | --- | --- |
| Learn | 45 min | At most 2,200 words of prose visible without opening a collapsed block (hard limit 2,400) |
| Practice | 45 min | Three visible exercises |
| Quick revision | 10 min | Summary, cheat sheet, 8 to 12 flashcards |
| Test yourself | 15 min | 5 to 8 quiz questions, then 3 interview questions |

The lesson must show the time budget line (`.wl-daybudget`) under the opening hook, and the header time label must agree with it.

### 3.3 Opening of the lesson

1. A hook: why this matters, and one **big idea** sentence that the lesson actually teaches.
2. Exactly four learning objectives, each with a one-line reason.
3. A **Before you start** box (`.wl-before`) with 2 to 4 bullets: what the learner must already know, each linked to the lesson that taught it. The author must open each linked lesson and confirm it teaches that. [11.2]
4. From day 2 of a phase, a one-sentence recap of the previous day (`.wl-recap`) at the top of the concepts.

### 3.4 Concepts (theory)

1. Four to six sections. Each opens with an everyday scenario or analogy, and the main analogy says where it stops working. [3]
2. **Say it once.** Do not state the same facts as an intro, then as steps, then as bullets. Keep the clearest form. [11.3]
3. **Must know versus go deeper.** Internals, edge cases, history and secondary reference tables go in a collapsed `class="advanced"` block. Nothing a quiz question, an exercise or a later lesson depends on may be collapsed. [11.4]
4. **No unexplained tool.** A tool taught in a later or elective phase may appear only inside a "You will meet this later" note (`.wl-later`) with a one-sentence plain explanation. Prefer examples built from tools already taught.
5. Tables for comparisons, syntax templates where the topic has syntax, a Key terms list, one diagram with a one-sentence caption, and one "Pause and check" recall question.

### 3.5 Worked code

1. Every example must be complete and correct: it parses, it runs, all imports are present, and any printed output shown on the page is the real output of that code.
2. Each example has a "Why it matters" note. Comments in code and the text around it must describe what the code actually does.
3. The first two examples are visible; further examples go in "More examples (optional)".
4. One "Try it in your browser" block per day, in the language of the lesson, with "Try next" suggestions. Every "Try next" claim must be re-run and confirmed. [4, 5]
5. The theory, the worked code and the exercises of a day must be about the same topic.
6. Names must be consistent within a lesson (tables, columns, variables, file paths) or the difference must be stated.

### 3.6 Practice

1. The first exercise follows the worked example closely; the next two are independent. More exercises may sit under "Want more practice?".
2. Every exercise has a hint (`class="hint"`). The first two also have a solution (`class="solution"`) with the answer and a short **Why**. [11.5]
3. Solutions must be run before release wherever the tool can be run. Where it cannot (a cloud service, a paid platform), the solution mirrors the lesson's own worked examples, uses no invented flags or functions, and is listed as "not executed" in the release notes.
4. On the first three days of a phase, exercises and assignments use only what has been taught so far.
5. Assignments are titled "Optional stretch assignments".

### 3.7 Testing and revision

1. Each quiz question has exactly one correct option. The answers pane has one explanation per question, in the same order, saying why the right answer is right.
2. **Quizzes are stable.** Do not change released quiz questions, options or correct answers during a style or structure update. If a quiz is factually wrong, fix it as a separate, reviewed change.
3. Theory, summary, flashcards and quiz answers must agree with each other on every fact and number.
4. In the early stages of a track, the interview pane starts with a note that it is for later, when job hunting.

## 4. Interactive learning

1. **Runner matches the subject.** SQL lessons use the SQL console, Python lessons the Python runner, command-line lessons the terminal sandbox, web lessons the web preview. Never use a Python simulation where a real runner for the subject exists. [5]
2. A simulation must be labelled as a simulation, must behave like the real tool, and must not crash on empty or failure paths.
3. Output must be deterministic: seed random numbers and use fixed dates.
4. **Step-by-step visualizer.** Every complete Python example and every multi-statement SQL console should have a "Watch it run" recording. After any change to example code, rebuild the recordings (Section 6). [5.7]

## 5. Writing and accessibility

1. No placeholder text, no generation artefacts (stray Markdown fences, escaped HTML tags showing as text, literal `\n`).
2. Text contrast at least 4.5:1 in light and dark themes; diagrams have text alternatives; all controls work from the keyboard. [6]
3. Nothing is deleted to make a lesson shorter. Merge what repeats, collapse what is optional, label what is advanced.
4. Lessons must work at phone width with no horizontal scrolling.

## 6. Before any content is released

Run from the site root (`WiseLight/`). All of these must pass.

| Check | Command | Must show |
| --- | --- | --- |
| Lesson standard | `python3 tools/check_beginner_standard.py [phase-folder]` | `0 failing` |
| Links | `python3 tools/check_links.py` | no broken links in the track |
| Visualizer recordings | `python3 tools/build_viz.py --python <python with numpy and pandas> [phase-folder]` | run after the last code change |
| Search | `python3 tools/build_search_index.py`, then bump `SEARCH_INDEX_V` in `assets/js/app.js` | new lessons indexed |
| Cache versions | bump `?v=` for any changed shared file in `assets/` on every page | no page left on an old version |
| Browser | open the roadmap, the phase overview and each new lesson | no script errors, every tab opens, collapsed blocks start closed, runners start |

Also required:

1. **Back up first.** Copy the pages you will change into `_archive/` before a bulk change.
2. **Pilot first.** Apply a new pattern to two to five lessons, review, then roll out.
3. **Register the content.** Set `folder`, `days`, `authored`, `optional` or `choice` in `assets/js/curricula.js`.
4. **Deliberate code corrections** to a released lesson are listed with a reason in `tools/beginner_standard_code_fixes.json`.
5. **Record the change** in the change log of `docs/Course_Authoring_Skills.md`.

## 7. Definition of done for one lesson

- [ ] All panes present, in order, with real content.
- [ ] Time budget line, Before-you-start box with verified links, recap (day 2 onward).
- [ ] Learn tab within 2,200 visible words; optional depth collapsed; no unexplained tool or term.
- [ ] Every example runs; printed output matches; names are consistent.
- [ ] Theory, code and practice cover the same topic.
- [ ] Three visible exercises, each with a hint; first two with a tested solution and a Why.
- [ ] 5 to 8 quiz questions with one correct option each and matching explanations; 3 interview questions; 8 to 12 flashcards.
- [ ] Facts agree across theory, summary, flashcards and quiz answers.
- [ ] Registered in `curricula.js`; listed on the phase overview page.
- [ ] All checks in Section 6 pass.

## 8. Review and sign-off

1. Content written with AI assistance must be read by a subject expert before release. The expert confirms facts, commands and product behaviour.
2. Anything not executed on the real tool is listed for the expert to run once.
3. A lesson is released only when Section 7 is complete and the expert has signed off.
