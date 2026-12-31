# WiseLight — CDE Authoring Backlog

Companion to `New_Requirements.md`. Lists every content gap left after the December 2026 platform refactor, with a suggested plan for each.
Lesson titles and counts below were read from the project files on 2026-12-26. **Suggested day topics are proposals for review**, derived from each phase's roadmap topics (`assets/js/curricula.js`) and what the existing lessons already cover.

> **Update 2026-12-27:** Decision by the project owner: each phase keeps the number of days already authored (the original project requirement). Items **B** and **C** are no longer needed, and `curricula.js` now sets `days` equal to the authored lesson count for every phase (211 days across 25 phases). Only item **A** (new phases Snowflake, Flink and GCP, 24 days) adds days, for a total of 235.

## Summary

| # | Action item | Phases | Lessons to add / change |
| --- | --- | --- | --- |
| A | Author new phases | 11 Snowflake, 21 Flink, 26 GCP | 24 new lessons (7 + 6 + 11) |
| B | Fill phases that have fewer lessons than planned days | 21 phases | 29 new lessons |
| C | Reconcile phases that have more lessons than planned days | 5 Shell, 7 Kubernetes, 22 Terraform, 23 CI/CD | merge 6 lessons (or raise planned days) |
| D | Complete stub lessons | 28 End-to-End Projects, Days 10–18 | 9 lessons need Practice / Summary (and Code for Days 13–18) |
| E | Add hints and solutions to practice | all phases | add `hint` / `solution` blocks to exercises |

Currently 211 lessons exist. 211 + 24 (A) + 29 (B) − 6 (C merges) = 258, matching the 258 planned days.

---

## How to add or change a lesson (applies to every item)

1. **Start from a template**: copy an existing day page from a similar phase (e.g. `phase-21_AWS/day-02.html` for a cloud lesson). Keep all 14 legacy sections (`objectives, theory, visual, code, practice, assignments, quiz, answers, interview, mistakes, summary, cheatsheet, flashcards, resources`). `app.js` regroups them into the 5 tabs automatically.
2. **Set the phase key** in two places:
   * `<button id="markCompleteBtn" data-phase="<key>" data-day="day-NN">`
   * `window.CDE_ACTIVE_PAGE = '<key>'`
   The key comes from `curricula.js` (e.g. Docker = `phase-17`, Snowflake = `cde-snowflake`).
3. **Quiz**: each `.quiz-q` needs exactly one option with `data-correct="true"`. Keep the Answers section with **one `.answer-item` (or `.card`) per question, in the same order**. That is how each explanation is shown under its question after submission.
4. **Flashcards**: set `window.FLASHCARD_DATA = [{q, a}, ...]` (aim for 8–12).
5. **Day navigation**: `prev-btn` / `next-btn` link to neighbouring `day-NN.html`. Links across phase boundaries are rewritten automatically, so the last day can point anywhere.
6. **Update `assets/js/curricula.js`**: set `authored:` to the new lesson count for the phase. For a new phase, also set `folder:`.
7. **Phase overview**: add the day to the phase `index.html` day list.
8. **Script tags** (in this order): `../assets/js/curricula.js?v=4` then `../assets/js/app.js?v=4`. Bump `?v=` everywhere if `app.js` changes.

**Progress caveat**: progress is stored per `phase key + day-NN`. Renumbering existing files (inserting a day in the middle, or merging) moves a learner's saved completion to a different lesson. That is acceptable for the POC. If it matters, add new lessons at the end of the phase instead of renumbering.

---

## A. New phases (no lessons yet)

Suggested folders: `phase-26_Snowflake`, `phase-27_Flink`, `phase-28_GCP`. Folder numbers are legacy IDs, not display order. Display order comes from `num` in `curricula.js`. Keep the existing keys `cde-snowflake`, `cde-flink`, `cde-gcp` so the roadmap anchors keep working.

### Phase 11 — Snowflake (7 days) · Core Data Skills
Roadmap topics: Virtual Warehouses, Micro-partitions, Time Travel, Snowpipe, Streams & Tasks.
Avoid repeating Data Warehousing Day 2 (*Snowflake Architecture & Workload Patterns*). Day 1 should be hands-on rather than conceptual.

| Day | Suggested lesson |
| --- | --- |
| 1 | Snowflake hands-on setup: accounts, roles, virtual warehouses (sizing, auto-suspend, multi-cluster) |
| 2 | Loading data: stages, file formats, `COPY INTO`, semi-structured data (VARIANT, FLATTEN) |
| 3 | Micro-partitions, pruning, clustering keys and the Query Profile |
| 4 | Time Travel, Fail-safe and zero-copy cloning |
| 5 | Snowpipe and continuous ingestion |
| 6 | Streams & Tasks: CDC pipelines inside Snowflake |
| 7 | Mini Project: incremental ELT pipeline (stage → Snowpipe → stream → task → reporting table) |

### Phase 21 — Stream Processing: Apache Flink (6 days) · Pipelines & Streaming
Roadmap topics: DataStream API, Event Time, Watermarks, State, Flink SQL. Builds on Kafka (Phase 20).

| Day | Suggested lesson |
| --- | --- |
| 1 | Stream processing concepts and Flink architecture (JobManager, TaskManagers, slots) |
| 2 | DataStream API: sources, transformations, sinks |
| 3 | Event time, watermarks and windows (tumbling, sliding, session) |
| 4 | State, checkpoints, savepoints and exactly-once |
| 5 | Flink SQL and Table API with the Kafka connector |
| 6 | Mini Project: Kafka → Flink → sink real-time aggregation pipeline |

### Phase 26 — GCP for Data Engineers (11 days) · Cloud Platforms
Roadmap topics: GCS, BigQuery, Dataflow, Pub/Sub, Dataproc, Composer. Mirrors the AWS and Azure phases (10 lessons + mini project). Avoid repeating Data Warehousing Day 3 (*BigQuery Architecture & Serverless Analytics*).

| Day | Suggested lesson |
| --- | --- |
| 1 | GCP fundamentals: projects, IAM, service accounts |
| 2 | Cloud Storage (GCS) and data lake layout |
| 3 | BigQuery hands-on: datasets, loading, querying |
| 4 | BigQuery advanced: partitioning, clustering, cost controls |
| 5 | Pub/Sub messaging |
| 6 | Dataflow (Apache Beam) batch and streaming |
| 7 | Dataproc: managed Spark |
| 8 | Cloud Composer (managed Airflow) |
| 9 | Cloud Functions, Cloud Run and Workflows |
| 10 | Governance and security: Dataplex, Data Catalog, KMS, VPC Service Controls |
| 11 | Mini Project: build a GCP data platform (GCS → Dataflow → BigQuery, orchestrated by Composer) |

---

## B. Phases with fewer lessons than planned days

Existing lessons were checked against each phase's roadmap topics. The suggestions fill topics that are not yet covered. Where a phase ends with a mini project, insert the new lessons **before** it (renumbering, see caveat) or append them after it.

| Phase | Planned | Existing | Add | Suggested new lesson(s) | Reason |
| --- | --- | --- | --- | --- | --- |
| 1 Python | 15 | 14 | 1 | Python for data work: type hints, dataclasses, config files and CLIs (`argparse`) | Prepares for production-style scripts before the ETL mini project |
| 2 SQL | 13 | 12 | 1 | Transactions, isolation levels, locking and set operations | Not covered by Days 1–12 |
| 3 Linux | 10 | 8 | 2 | (a) SSH keys, `scp`/`rsync` and working on remote servers; (b) Disk, logs and troubleshooting (`df`, `du`, `journalctl`, `logrotate`) | SSH is a roadmap topic; disk and logs are not covered |
| 4 Git & GitHub | 7 | 6 | 1 | Branching strategies: Git Flow, trunk-based development, conventional commits | Git Flow is a roadmap topic |
| 6 Docker | 6 | 5 | 1 | Registries, multi-stage builds and image security | Registry is a roadmap topic |
| 8 Python Libraries | 14 | 10 | 4 | (a) SQLAlchemy and database connectivity; (b) Data validation with Pydantic; (c) Nested JSON, datetime and time-zone handling; (d) Large-file processing: chunking, memory, DuckDB | SQLAlchemy is a roadmap topic and is not yet covered |
| 9 Data Modeling | 7 | 6 | 1 | Data Vault 2.0 and lakehouse modeling (one-big-table, wide tables) | Rounds out modeling approaches |
| 10 Data Warehousing | 8 | 7 | 1 | ETL vs ELT and loading strategies (full, incremental, CDC, MERGE) | ETL vs ELT is a roadmap topic |
| 12 Data Quality & Observability | 10 | 8 | 2 | (a) Soda Core and SQL-based checks; (b) Alerting, SLAs/SLOs and quality dashboards | Soda Core and Alerting are roadmap topics |
| 13 Data Governance & Cataloging | 10 | 8 | 2 | (a) Data catalogs and metadata management (business glossary, DataHub/OpenMetadata); (b) Data sharing and data products (Delta Sharing) | Cataloging is in the phase name |
| 14 Lakehouse | 10 | 8 | 2 | (a) Table maintenance: compaction, OPTIMIZE, Z-order / liquid clustering, VACUUM; (b) Format interoperability and catalogs (UniForm, Glue / Unity catalogs) | Operational topics not yet covered |
| 15 dbt | 7 | 6 | 1 | Incremental models, environments and dbt CI/deployment | Production dbt usage |
| 16 Apache Spark | 10 | 9 | 1 | Spark internals: Catalyst, Tungsten, AQE and reading the Spark UI | Catalyst is a roadmap topic |
| 17 PySpark | 11 | 10 | 1 | Testing PySpark code and Pandas UDFs | Testing and Pandas UDFs are roadmap topics |
| 18 Databricks | 10 | 9 | 1 | Declarative Automation Bundles and MLflow basics | Bundles and MLflow are roadmap topics |
| 19 Apache Airflow | 8 | 7 | 1 | TaskFlow API, dynamic DAGs, datasets and deployment | Modern Airflow patterns |
| 20 Apache Kafka | 7 | 6 | 1 | Reliability: delivery semantics, idempotent producers, transactions, monitoring | Needed before Flink exactly-once |
| 24 AWS | 11 | 10 | 1 | Cost, monitoring and security (CloudWatch, KMS, VPC endpoints) | Operations day, matches Azure/GCP |
| 25 Azure | 11 | 10 | 1 | Microsoft Fabric overview, cost management and monitoring | Operations day |
| 27 System Design | 10 | 8 | 2 | (a) Distributed-systems fundamentals: CAP, partitioning, replication, consistency; (b) Mock system-design interviews (two case studies) | CAP is a roadmap topic |
| 28 End-to-End Projects | 19 | 18 | 1 | Capstone review and final assessment | Closes the course |
| **Total** | | | **29** | | |

Note: Phase 28 also has stub lessons (see D).

### Existing lessons for reference (short phases)

* **Python**: 1 Setup · 2 Variables & types · 3 Operators & control flow · 4 Loops · 5 Functions · 6 Collections · 7 Strings & Mini Project #1 · 8 File handling · 9 Exceptions · 10 Modules & venvs · 11 OOP · 12 Decorators, generators, lambda · 13 Logging, debugging & pytest · 14 Mini Project: ETL pipeline
* **SQL**: 1 SELECT/WHERE · 2 Filtering · 3 Sorting & limiting · 4 GROUP BY/HAVING · 5 JOINs · 6 Subqueries · 7 DDL & DML · 8 Indexes & performance · 9 Window functions · 10 CTEs & recursive · 11 Views & stored procedures · 12 Mini Project
* **Linux**: 1 File system navigation · 2 File operations · 3 Permissions & users · 4 Processes & monitoring · 5 Networking · 6 Packages & services · 7 Cron, env vars & automation · 8 Mini Project
* **Git**: 1 Basics · 2 Branching & merging · 3 Remotes · 4 GitHub workflows · 5 Advanced Git · 6 Mini Project: GitHub Actions CI/CD
* **Docker**: 1 Fundamentals · 2 Images & Dockerfiles · 3 Volumes & networking · 4 Compose · 5 Mini Project
* **Python Libraries**: 1 NumPy · 2 Pandas I/O · 3 Pandas filter/group/join · 4 Polars · 5 Matplotlib · 6 OpenPyXL · 7 PyArrow/Parquet · 8 Requests · 9 REST ingestion patterns · 10 Mini Project
* **Data Modeling**: 1 ER diagrams · 2 Normalization · 3 Kimball · 4 Facts, dims & grain · 5 Star/snowflake & SCD · 6 Mini Project
* **Data Warehousing**: 1 Concepts, OLTP vs OLAP · 2 Snowflake · 3 BigQuery · 4 Redshift · 5 Partitioning & layout · 6 Cost & tuning · 7 Mini Project
* **Data Quality**: 1 Fundamentals · 2 Profiling & validation · 3 Great Expectations · 4 dbt tests & contracts · 5 Anomaly & drift · 6 Observability · 7 Incidents & RCA · 8 Mini Project
* **Governance**: 1 Frameworks · 2 Unity Catalog · 3 Lineage · 4 PII & masking · 5 GDPR & CCPA · 6 Access control · 7 Audit & retention · 8 Mini Project
* **Lakehouse**: 1 Architecture · 2 Delta Lake · 3 Iceberg · 4 Hudi · 5 Medallion · 6 Parquet/ORC/Avro · 7 JSON & CSV at scale · 8 Mini Project
* **dbt**: 1 Intro & setup · 2 Models & materializations · 3 Tests & docs · 4 Sources, seeds, snapshots · 5 Macros & packages · 6 Mini Project
* **Spark**: 1 Architecture · 2 RDDs · 3 Spark SQL & DataFrames · 4 Transformations & actions · 5 Joins, aggregations, windows · 6 I/O · 7 Performance & partitioning · 8 Structured Streaming · 9 Mini Project
* **PySpark**: 1 SparkSession · 2 Creation & schema · 3 Columns & expressions · 4 Filter, sort, dedup · 5 Joins & set ops · 6 Aggregations & pivot · 7 Windows · 8 UDFs & complex types · 9 I/O & Delta · 10 Mini Project
* **Databricks**: 1 Workspace · 2 Compute · 3 Notebooks · 4 Databricks SQL · 5 Delta Lake · 6 Unity Catalog · 7 Lakeflow Jobs · 8 Lakeflow Spark Declarative Pipelines · 9 Mini Project
* **Airflow**: 1 Architecture · 2 DAGs · 3 Operators & sensors · 4 Dependencies, branching, XComs · 5 Connections & hooks · 6 Testing & monitoring · 7 Mini Project
* **Kafka**: 1 Architecture · 2 Producers · 3 Consumers & groups · 4 Topics & partitions · 5 Connect & Schema Registry · 6 Mini Project
* **AWS**: 1 IAM · 2 S3 · 3 Glue · 4 Athena · 5 Redshift · 6 Lambda & Step Functions · 7 EMR · 8 Kinesis · 9 Lake Formation · 10 Mini Project
* **Azure**: 1 Identity · 2 ADLS Gen2 · 3 ADF basics · 4 ADF advanced · 5 Synapse · 6 Event Hubs & Stream Analytics · 7 Azure Databricks · 8 Functions & Logic Apps · 9 Purview & security · 10 Mini Project
* **System Design**: 1 Fundamentals · 2 Storage at scale · 3 Batch architecture · 4 Streaming architecture · 5 Modeling for scale · 6 Architecture patterns · 7 Cost, performance, reliability · 8 Mini Project

---

## C. Phases with more lessons than planned days

The extra lessons currently count towards progress and are labelled "extra lesson" in the lesson header. Choose one option per phase:

* **Option 1 — Merge** to match the roadmap (recommended, keeps the 258-day total).
* **Option 2 — Keep** the lessons and raise `days:` in `curricula.js`. This changes the course total from 258 and must also be changed in `New_Requirements.md`.

| Phase | Planned | Existing | Suggested merge (Option 1) | Result |
| --- | --- | --- | --- | --- |
| 5 Shell Scripting | 4 | 6 | Day 2 *Conditionals* + Day 3 *Loops & Arrays* → "Control Flow: Conditionals, Loops & Arrays"; Day 4 *Functions & Exit Codes* + Day 5 *Text Processing* → "Functions, Exit Codes & Text Processing" | 1 Bash Fundamentals · 2 Control Flow · 3 Functions & Text Processing · 4 Mini Project |
| 7 Kubernetes | 7 | 8 | Day 5 *ConfigMaps & Secrets* + Day 6 *Storage: PV, PVC & StorageClasses* → "Configuration & Storage" | 1 Architecture · 2 Pods · 3 Deployments · 4 Services · 5 Config & Storage · 6 Helm & Monitoring · 7 Mini Project |
| 22 Terraform | 4 | 6 | Day 1 *IaC & Fundamentals* + Day 2 *Resources, Variables & Outputs* → "Terraform Fundamentals"; Day 4 *Modules* + Day 5 *Advanced Patterns* → "Modules & Best Practices" | 1 Fundamentals · 2 Providers & State · 3 Modules & Best Practices · 4 Mini Project |
| 23 CI/CD | 5 | 6 | Day 2 *GitHub Actions* + Day 3 *Azure DevOps Pipelines* → "CI/CD Tooling: GitHub Actions & Azure DevOps" | 1 Fundamentals · 2 Tooling · 3 Testing Pipelines · 4 Deployment Strategies · 5 Mini Project |

Kubernetes roadmap topics *Operators* and *Spark on K8s* are not covered by any lesson title. Add them to the Helm lesson or the mini project when merging.
Git Day 6 (*Mini Project: GitHub Actions CI/CD*) overlaps with CI/CD Day 2. Cross-reference it rather than repeating it.

**How to merge two lessons**: combine each of the 14 sections from both files into the earlier file. Trim the quiz to 5–8 questions and keep the answers in the same order. Combine the flashcards. Delete the later file, renumber the remaining files, fix the `prev-btn` / `next-btn` links and the phase `index.html` list, and set `authored:` in `curricula.js`.

---

## D. Stub lessons — Phase 28 End-to-End Projects

In Days 10–18 the **Practice** section only contains the placeholder "Step-by-step guide." and **Summary** is near-empty (about 50 characters). In Days 13–18 the **Code** section is also a placeholder (about 36 characters). The other sections have content.

| Day | Lesson | Needs |
| --- | --- | --- |
| 10 | Cloud Analytics — Design | Practice, Summary |
| 11 | Cloud Analytics — Implementation | Practice, Summary |
| 12 | Cloud Analytics — Deploy & Test | Practice, Summary |
| 13 | Data Mesh — Design | Practice, Summary, Code |
| 14 | Data Mesh — Implementation | Practice, Summary, Code |
| 15 | Data Mesh — Deploy & Test | Practice, Summary, Code |
| 16 | Portfolio — GitHub & README | Practice, Summary, Code (README / repo template) |
| 17 | Portfolio — Resume & LinkedIn | Practice, Summary, Code (or a template instead of code) |
| 18 | Portfolio — Interview Prep | Practice, Summary, Code (or a question bank instead of code) |

The Practice sections should follow the same step-by-step structure as Days 1–9 of this phase.

---

## E. Hints and solutions for practice exercises

Requirement (§3.1 Practice tab): exercises should have expandable hints and solutions. Almost none do today. In the Practice sections, only Python Day 1 (inline "Hint:"), Python Day 7 ("Complete Solution" for the mini project) and Spark Day 1 (inline "hint") contain hint or solution text. Two other Practice matches are not hints or solutions: Kubernetes Day 4 ("DNS resolution") and System Design Day 4 (the exercise asks you to "implement solutions"). All other keyword matches were in Assignments.

**Markup convention** (already supported by `app.js`): any element inside a lesson section with class `hint`, `solution` or `advanced` is turned into a collapsed "Show hint / Show solution / Go deeper" block. An optional `data-label` overrides the button text.

```html
<div class="card mb-12">
  <div class="card-title">Exercise 1: Employee Classification</div>
  <p>Given employee data ... add tax_bracket, seniority and full_label columns.</p>
  <div class="hint">Use <code>when()</code> / <code>otherwise()</code> for each banded column.</div>
  <div class="solution">
    <div class="code-block"><pre>df.withColumn("seniority", ...)</pre></div>
    <p>Why: ...</p>
  </div>
</div>
```

**Suggested rollout**: one hint per exercise and a solution for at least the first two exercises of each day, starting with the Foundations phases (1–7) because beginners need them most. Mini-project days should get a reference solution and a short explanation of the design choices.

---

## Definition of done for each lesson

* All 14 sections have real content (no placeholders).
* Quiz has 5–8 questions, one correct option each, with answers in the same order.
* 8–12 flashcards.
* At least one hint per exercise; solutions where the requirements call for them.
* `data-phase`, `CDE_ACTIVE_PAGE`, day-nav links, the phase `index.html` list and `authored:` in `curricula.js` are updated.
* Page opens with no console errors and shows 5 tabs. The Test Yourself tab reveals per-question explanations after submission.

## Update 2026-12-27 (2): Section A authored

Section A is complete. All 24 lessons for the three new Cloud Data Engineer phases are written and live:

| Phase (display) | Key | Folder | Days |
| --- | --- | --- | --- |
| 11 Snowflake | cde-snowflake | phase-26_Snowflake | 7 |
| 21 Stream Processing: Apache Flink | cde-flink | phase-27_Flink | 6 |
| 26 GCP for Data Engineers | cde-gcp | phase-28_GCP | 11 |

Cloud Data Engineer now has 235 of 235 days authored across 28 phases. `curricula.js` has `folder` and `authored` set for all three. Each phase has an `index.html`, and Resources appear on the last day only.

Lesson navigation also changed (v7). The tab order is now Learn → Practice → Quick revision → Test yourself (→ Resources on a phase's last day). Every tab ends with a "Next: <tab>" button. The next-day button and the Mark as complete row show only on the last tab.

No backlog items remain for Cloud Data Engineer.

## Update 2026-12-30: items D and E reopened; beginner load standard

A file-by-file check on 2026-12-30 found that two items closed above are still open in `curricula/cloud-data-engineer/`:

* **D. Stub lessons, `phase-24_Projects`.** The Mistakes section is placeholder text ("Common pitfall.", "Anti-pattern.", "Oversight.") on all 18 days. Practice ("Step-by-step guide.") and Summary ("Deliverable 1 …") are placeholders on Days 10–18. The first code example on Days 13–18 is a dummy `SELECT * FROM table LIMIT 10;`. Interview answers on Days 1–9 are one-line fillers, and the cheat sheet on Days 10–18 is the same generic table.
* **E. Hints and solutions.** The track has 2 `class="hint"` blocks and 0 `class="solution"` blocks.

New item:

* **F. Beginner load standard** (`Course_Authoring_Skills.md` Section 11): two-hour day, "Before you start" box, recap line, repetition removed from theory, optional material collapsed as "Go deeper", no unexplained tools, hints and solutions, 5–8 quiz questions, phase reorder with a core path and electives.

| Step | Scope | Status |
| --- | --- | --- |
| F1 | Standard written (Section 11) | done |
| F2 | Pilot: Phase 1 Day 1, Phase 9 Day 6, Phase 18 Day 1 | done |
| F3 | Reorder phases, core path and electives (Lakehouse moved after PySpark by owner decision, 30 Dec) | done |
| F4 | Roll out Section 11 to all 235 lessons (item E: hints and solutions) | done, 235 of 235 pass the checker |
| F5 | Item D: complete `phase-24_Projects` | done, no placeholder text left |
| F6 | Phase overview pages | done |
| F7 | Step-by-step visualizer (Python and SQL) | done, 373 recordings on 209 lessons |
| F8 | Shared glossary page; visualizer for terminal sandboxes; run cloud and platform solutions on the real tools; expert verdicts on the 629-row fact-check sheet | open |
