# WiseLight repository layout

Adopted 28 Dec 2026 (v17). One platform, several independent tracks.

```
WiseLight/
├── index.html, curricula.html, playground.html, roadmap.html   pages shared by all tracks
├── assets/                 shared platform code, used by every track
│   ├── css/ fonts/ img/ vendor/ py/
│   ├── js/                 app.js, curricula.js, runners, term-*.js, search-index.js
│   └── data/               shared sample data (sql-seed-phase02.js: playground + Phase 2 database)
├── curricula/
│   ├── cloud-data-engineer/   phase-01_Python/ ... phase-28_GCP/ (index.html + day-NN.html)
│   ├── full-stack-developer/  planned (README only)
│   └── cybersecurity/         planned (README only)
├── shared/modules/         lessons used by more than one track (added when needed)
├── docs/                   Course_Authoring_Skills.md, New_Requirements.md, Authoring_Backlog.md,
│                           handoffs/, reviews/, design-system/
├── tools/                  build_search_index.py, migrate_layout.py, check_links.py
└── _archive/               backups and snapshots; never published
```

## Rules

* **Publish only** the root pages, `assets/`, `curricula/` and `shared/`. `docs/`, `tools/` and `_archive/` stay out of the published site.
* **Lesson links:** a page in `curricula/<track>/phase-XX_Topic/` reaches shared code with `../../../assets/...` and root pages with `../../../index.html`. Links to another phase in the same track are siblings (`../phase-YY_Topic/...`).
* **JavaScript links:** never hard-code `../`. Use `WL.phaseDir(p)`, `WL.folderPath(folder)` and `WL.rootFromPhase(p)` from `curricula.js`; each curriculum has a `path` field.
* **Progress keys** (`key` in `curricula.js`) never change when folders move, so saved learner progress keeps working.
* **Folder numbers are not display numbers.** `phase-09_Lakehouse` is shown as Phase 13; the order, the stage and core/elective status come only from `curricula.js` (`num`, `optional`, `choice`).
* **Shared resources:** anything used by two or more tracks goes in `assets/` (code, styles, data) or `shared/modules/` (lessons). Track-only material stays in its track. A track never links into another track's folder.
* **Cache versions:** a change to a shared asset affects every track; bump its `?v=` on every page and check all tracks.

## After adding or moving pages

1. `python3 tools/build_search_index.py`, then bump `SEARCH_INDEX_V` in `assets/js/app.js`.
2. `python3 tools/check_links.py` must report 0 broken links.
3. Back up into `_archive/` before any bulk change.

## Lesson sources and builders (v19)

```
content/<area>/<phase>/phase.yaml      phase facts and every day title
content/<area>/<phase>/day-NN.yaml     one lesson (the source of truth)
tools/lesson_builder/build.py          content -> HTML; runs every JavaScript example
tools/foundation_beginner/             beginner changes to the Common Foundation (specs + apply.py)
shared/modules/full-stack/phase-*/     published pages shared by Java, .NET and MERN
curricula/full-stack-developer/<track>/phase-*/   published pages for one track only
```

For phases built from `content/`, edit the YAML and rebuild; do not edit the HTML.
The builder runs JavaScript only. Java, T-SQL and Angular lessons will need their own run-and-verify step added before they are written.
