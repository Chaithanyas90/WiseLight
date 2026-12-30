# Shared modules

Lessons used by more than one track live here. Empty until a second track needs an existing lesson.

Rules:

* Rule of two: a lesson moves here only when two or more tracks use it. Until then it stays in its track folder.
* Never copy a lesson between tracks; list the shared phase in each track's entry in `assets/js/curricula.js` instead.
* A track never links into another track's folder; shared content is reached only through `shared/`.
* Progress is tracked per curriculum, so a shared page must be opened with its track context (for example `?c=cde`). Implement that in app.js before the first shared module goes live.
* Platform code (runners, CSS, vendor libraries, sample data) belongs in `assets/`, not here.
