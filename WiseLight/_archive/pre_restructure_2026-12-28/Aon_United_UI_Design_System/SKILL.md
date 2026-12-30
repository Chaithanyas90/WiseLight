---
name: aon-uui-design
description: Use this skill to generate well-branded interfaces and assets for Aon (Aon United UI / UUI, implementing the Aon Digital Design System), either for production or throwaway prototypes/mocks/etc. Contains essential design guidelines, colors, type, fonts, assets, and UI kit components for prototyping.
user-invocable: true
---

Read the `README.md` file within this skill, and explore the other available files.

If creating visual artifacts (slides, mocks, throwaway prototypes, etc), copy assets out
and create static HTML files for the user to view: link `colors_and_type.css` (the full
`--uui-*` token contract + base type) and `uui-components.css` (button/card/input/tag/
alert/tabs/table/etc. recreations), use the tokens, and lean on the assembled patterns in
`ui_kits/claims-portal/` (sign-in, dashboard, claims table, intake form, settings).

**Fastest start:** copy a full-page template from `examples/` and edit it —
`multi-step-form.html` or `dashboard-cards.html`. Both link only the two CSS files above.

If working on production code, copy assets and read the rules here to become an expert in
designing with this brand — then build with the real `@aonunited/react` package and
`--uui-*` tokens (never hand-roll what UUI provides). See the source notes in
`README.md` and `figma-make-kit/CLAUDE.md`.

Key things to honour (full detail in `README.md`):
- **Teal** (`--uui-teal-dark`) is the primary interactive colour; **signature red** is a
  sparingly-used brand accent, never the default action colour.
- Surfaces are white / light grey; text is slate; headings are navy.
- Type is semantic HTML (`<h1>`–`<h6>`, `<p>`) styled by tokens — no heading component.
  Sentence case everywhere except the all-caps h6 eyebrow. No emoji.
- Small radii, subtle single shadows, generous spacing, restrained motion.
- Icons via `UuiIcon` (FA-style names); here, Font Awesome 6 Free stands in (flagged).

If the user invokes this skill without any other guidance, ask them what they want to
build or design, ask some clarifying questions, and act as an expert designer who outputs
HTML artifacts _or_ production code, depending on the need.
