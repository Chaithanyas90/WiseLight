# Cybersecurity track

Status: planned (curricula.js id `cyber`, slug `cybersecurity`). Syllabus not yet designed (see docs/New_Requirements.md section 1.1).

When authoring starts, follow the Cloud Data Engineer layout:

* One folder per phase: `phase-XX_Topic/index.html` plus `day-01.html` ... `day-NN.html`.
* Pages link to shared code with `../../../assets/...` and to root pages with `../../../index.html`, `../../../roadmap.html`.
* Register each phase in `assets/js/curricula.js` (stable `key`, `folder`, `authored`) and set this track's `path` to `curricula/cybersecurity`.
* A lesson that another track also needs goes in `shared/modules/`, never a copy.
* Rebuild the search index (`python3 tools/build_search_index.py`) and run `python3 tools/check_links.py` after adding pages.
