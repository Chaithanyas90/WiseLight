# V18 rollout brief: beginner load standard for one Cloud Data Engineer phase

You are bringing **one phase folder** of `curricula/cloud-data-engineer/` up to Section 11 of `docs/Course_Authoring_Skills.md` (read Section 11 first; it is short). The learner is a complete beginner to this technology. Goal: a day takes about two hours, the learner always knows what is essential, never meets an unexplained tool, and has hints and solutions. **Nothing is deleted**: merge repetition, collapse optional depth, label.

Three finished examples to copy the markup from:
`phase-01_Python/day-01.html`, `phase-09_Lakehouse/day-06.html`, `phase-18_Kubernetes/day-01.html`. Compare each with its original in `_archive/v18_before_beginner_pilot/` to see exactly what kind of change is wanted.

## Course order (display number is NOT the folder number)

| # | Phase | Folder | Stage | Path |
| --- | --- | --- | --- | --- |
| 1 | Python Programming | `phase-01_Python` | Foundations | Core |
| 2 | SQL | `phase-02_SQL` | Foundations | Core |
| 3 | Linux | `phase-03_Linux` | Foundations | Core |
| 4 | Shell Scripting | `phase-05_Shell_Scripting` | Foundations | Core |
| 5 | Git & GitHub | `phase-04_Git` | Foundations | Core |
| 6 | Python Libraries for Data | `phase-06_Python_Libraries` | Core Data Skills | Core |
| 7 | Data Modeling | `phase-07_Data_Modeling` | Core Data Skills | Core |
| 8 | Data Warehousing | `phase-08_Data_Warehousing` | Core Data Skills | Core |
| 9 | dbt | `phase-10_dbt` | Core Data Skills | Core |
| 10 | Snowflake | `phase-26_Snowflake` | Core Data Skills | Elective |
| 11 | Apache Spark | `phase-11_Spark` | Big Data and Lakehouse | Core |
| 12 | PySpark | `phase-12_PySpark` | Big Data and Lakehouse | Core |
| 13 | Lakehouse & Modern Data Storage | `phase-09_Lakehouse` | Big Data and Lakehouse | Core |
| 14 | Databricks | `phase-13_Databricks` | Big Data and Lakehouse | Core |
| 15 | Docker | `phase-17_Docker` | Pipelines and Streaming | Core |
| 16 | Apache Airflow | `phase-14_Airflow` | Pipelines and Streaming | Core |
| 17 | Apache Kafka | `phase-15_Kafka` | Pipelines and Streaming | Core |
| 18 | Stream Processing: Apache Flink | `phase-27_Flink` | Pipelines and Streaming | Elective |
| 19 | Data Quality & Observability | `phase-16_Data_Quality` | Trustworthy Data | Core |
| 20 | Data Governance & Cataloging | `phase-25_Governance` | Trustworthy Data | Core |
| 21 | AWS for Data Engineers | `phase-21_AWS` | Cloud and DataOps | Core if chosen cloud |
| 22 | Azure for Data Engineers | `phase-22_Azure` | Cloud and DataOps | Core if chosen cloud |
| 23 | GCP for Data Engineers | `phase-28_GCP` | Cloud and DataOps | Core if chosen cloud |
| 24 | Terraform | `phase-19_Terraform` | Cloud and DataOps | Core |
| 25 | CI/CD for Data Pipelines | `phase-20_CICD` | Cloud and DataOps | Core |
| 26 | Kubernetes | `phase-18_Kubernetes` | Cloud and DataOps | Elective |
| 27 | System Design | `phase-23_System_Design` | Job-Ready | Core |
| 28 | End-to-End Projects | `phase-24_Projects` | Job-Ready | Core |

A lesson may assume only phases with a smaller number, and never an elective phase. Links to another phase are siblings: `../phase-12_PySpark/day-02.html`.

## What to do on every day-NN.html of your phase

Already done by script on every page (do not repeat): the `.wl-daybudget` line, the "Optional stretch assignments" label, the interview note.

1. **Before you start.** Directly after the `.wl-daybudget` div, add
   `<div class="wl-before"><div class="wl-before-title">Before you start</div><ul>…</ul></div>` with 2–4 bullets: what the learner must already know, each linked to the earlier lesson (same phase or an earlier phase in the table). Open the linked page to confirm it really teaches that. Day 1 of the phase also names the earlier phases it builds on.
2. **Recap (days 2+).** First element inside the theory pane: `<p class="wl-recap"><strong>Yesterday:</strong> …one sentence… Today …</p>`.
3. **Say it once.** In each theory section, where the intro, the `ol.wl-steps` and the `ul.wl-points` restate the same facts, keep the clearest form and merge any unique detail into it. Every fact must survive somewhere on the page.
4. **Must know vs go deeper.** Keep the core open. Wrap internals, edge cases, history and secondary reference material in `<div class="advanced" data-label="Go deeper: … (optional)">…</div>` (the site renders it collapsed). In the code pane, examples beyond the first two can go in `<details class="wl-more"><summary>More examples (optional) · N more</summary>…</details>` if not already. Never collapse something a quiz question, an exercise or the next day depends on. Target: Learn tab at most 2,200 visible prose words (the checker fails above 2,400).
5. **No unexplained tool.** If a tool from a later or elective phase is named, either replace the example with one from tools already taught, or add one `<div class="wl-later"><strong>You will meet this later.</strong> …one plain sentence per tool…</div>` near first use. Also explain any jargon word the first time it appears.
6. **Old phase numbers in prose.** Text such as "Phase 15 connection" or "Phase 6 takes you back to Python" uses old numbers. Rewrite to use the phase **name** ("the Kafka phase"), and make sure the direction is right under the new order (do not say "next" about a phase that is no longer next; the page's next/previous buttons are generated automatically, leave them). Do not edit `<title>`.
7. **Practice safety net.** In the practice pane (or the mini-project pane): every visible exercise gets `<div class="hint">…</div>`; the first two exercises also get `<div class="solution">…</div>` containing the answer (code in the page's usual `code-block` markup with a `solution · <lang>` label) and a `<p><strong>Why:</strong> …</p>`. Where exercises are list items, put the hint/solution inside the `<li>`. The first exercise should follow the worked example closely; add one intro sentence to the practice pane saying so. On days 1–3 of the phase, if an exercise or assignment needs something not yet taught, add a `.wl-later` note or a hint that supplies it. Existing inline "Hint:" text moves into the hint block.
8. **Solutions must be right.** Run every Python solution (`python3 -I file.py`) and every SQL solution (`sqlite3`, creating the tables the exercise describes or the ones in `assets/data/sql-seed-phase02.js`) and every plain bash solution before you put it on the page. For tools you cannot run here (Spark, cloud CLIs, kubectl, Terraform, Airflow, Kafka, dbt, Snowflake, Databricks), mirror the commands and APIs of the lesson's own worked examples and keep solutions short and standard; do not invent flags or functions.
9. **Placeholders.** Replace any filler text ("Step-by-step guide.", "Common pitfall.", "Anti-pattern.", "Oversight.", "Deliverable 1/2/3", a dummy `SELECT * FROM table LIMIT 10;` example, one-line interview answers such as "Walk through architecture decisions.") with real content specific to that day, in the same markup as the neighbouring complete days.

## Do not

* Do not change the quiz pane or the answers pane at all (the checker compares them byte for byte).
* Do not change or remove any `<pre>` content, table, runnable-block attribute (`data-wl-*`), pane id, `<script>`/`<link>` tag, `FLASHCARD_DATA`, or the day navigation.
* Do not edit files outside your phase folder (not `index.html` of other phases, not `assets/`, not `docs/`). Your phase's own `index.html`: only fix old phase numbers in prose.
* Do not use em dashes in new text; write plain, short sentences in second person. Never invent facts; if unsure, leave the original wording.
* Do not run git commands that change state (no commit, checkout, stash, reset).

## How to work

Work through the days in order. Read a day fully before editing it. Prefer the Edit tool or small Python scripts with exact-match replacements that assert the match count. After each day run:

`python3 tools/check_beginner_standard.py <your-folder>`

from `/home/user/chaithanyas90/wiselight/WiseLight`. Finish only when it prints `0 failing` for your folder. WARN lines (Learn tab 2,200–2,400 words) are acceptable when trimming further would hide essential material.

## Final report (keep it under 200 words)

* Lessons changed, and checker result line.
* Any FAIL you could not clear, with the reason.
* Solutions you could not execute (tool not available).
* Any factual error or broken example you noticed but did not change (file and one line each).
