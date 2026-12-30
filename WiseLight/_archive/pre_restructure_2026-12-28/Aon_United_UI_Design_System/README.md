# Aon United UI (UUI) — Claude Design Kit

This project is a **design-system source of truth** for **Aon United UI (UUI)**, the
codified component library that implements the **Aon Digital Design System (DDS v2.0)**.
It gives design agents everything needed to produce on-brand Aon interfaces and
assets — tokens, type, colour, components, a working UI kit, and brand guidance —
for both throwaway prototypes/mocks and production work.

> **Aon** is a leading global professional-services firm providing risk, retirement and
> health solutions — a global insurance and reinsurance broker. Its software is
> professional, calm and trustworthy enterprise UI. The signature colour is **red**
> (used sparingly as a brand accent); the primary interactive colour is **teal**.

## Two names, one system

- **Aon Digital Design System (DDS)** — Aon's official design source of truth
  (principles, tokens, component specs). Documented at `designsystem.aon.com`.
- **United UI (UUI)** — the **code** that implements the DDS, shipped as
  `@aonunited/react` (React proxies over `@aonunited/web-components`).

Everything here mirrors UUI so that static HTML artifacts come out on-brand for Aon
without needing the real npm package.

---

## Sources

This kit was distilled from the **UUI Figma Make kit** repository (read-only, mounted
locally as `figma-make-kit/`). It is the guidelines half of a published npm package,
`@aonunited/figma-make-kit`, that depends on the real component packages. Key sources
inside it:

| Source | What it provided |
|---|---|
| `figma-make-kit/DESIGN.md` | The 9-section design-system summary (visual theme, colour, type, components, layout, depth, do's/don'ts, responsive, agent guide). |
| `figma-make-kit/guidelines/foundations/` | `colour.md`, `typography.md`, `spacing.md`, `overview.md` — the curated token foundations. |
| `figma-make-kit/guidelines/components/` | ~70 per-component docs (props, variants, examples). |
| `figma-make-kit/guidelines/composition/examples/` | App-shell, dashboard, data-table, intake-form, settings reference compositions. |
| `figma-make-kit/guidelines/reference/colour-palette.md` | Verbatim DDS palette incl. the data-viz colours. |
| `figma-make-kit/CLAUDE.md`, `README.md`, `setup.md` | Install, theming and hard rules. |

Other references named in those docs (not directly accessible here, recorded in case
the reader has access):

- **Aon DDS** docs: `https://designsystem.aon.com` (e.g. `/foundations/color`, `/foundations/type`).
- **Component packages**: `@aonunited/react` & `@aonunited/web-components` (v0.30.279),
  published to Aon Artifactory `https://artifactory.aon.com/...` and a Figma private npm registry.
- **Fonts**: Helvetica Now, loaded in production from `https://cyqu.aon.com/branding/font/unitedui.css`.
- Underlying token file in the source monorepo: `libs/web-components/src/global/variables.scss`.

---

## CONTENT FUNDAMENTALS

How Aon/UUI writes copy. The voice is **professional, clear and reassuring** — an
enterprise tool for brokers and risk professionals, never playful or salesy.

- **Tone:** calm, competent, plain-spoken. Favour clarity and restraint over
  decoration — in words as in visuals. No hype, no exclamation marks, no jargon for
  its own sake.
- **Person:** address the user directly as **"you"** ("We will only use this to contact
  you", "Manage how the Claims Portal notifies you"). The product/company is "we" only
  when describing what the system does on the user's behalf. Mostly the UI is
  impersonal and task-focused.
- **Casing:** **sentence case** everywhere — headings, buttons, labels, menu items
  ("New claim", "Save changes", "Date of loss", "Line of business"). The **only**
  uppercase is the `<h6>` eyebrow label (a small all-caps section label) and table
  column headers. Never Title Case buttons or headings.
- **Labels & actions:** short, verb-led button labels ("Save changes", "Submit claim",
  "Export", "View policy"). Form labels are nouns ("Email address", "Policy holder").
  Pair a single primary action with low-emphasis supporting ones ("Submit claim" +
  "Cancel").
- **Messaging:** factual and specific. Errors say what to do ("Enter a valid email
  address", "Some required fields are missing or invalid"), not just that something
  broke. Confirmations are brief ("Saved", "Your changes have been saved").
- **Numbers & domain language:** insurance/risk vocabulary — claims, policy holder,
  line of business, reserve, cycle time, recovery rate. Format numbers with thousands
  separators and currency symbols ("1,284", "$184,000", "12.4 days").
- **Emoji:** **none.** This is a formal enterprise system; emoji are never used.
- **Vibe in one line:** *the quiet confidence of a trusted advisor* — everything is
  legible, ordered and understated.

---

## VISUAL FOUNDATIONS

The motifs and foundations that make a screen look like Aon. Full token values live in
`colors_and_type.css`; component looks in `uui-components.css`.

### Colour
- **Surfaces** are white and very light grey. Page background is `--uui-gray-08`
  (`#f9fcfc`); cards/surfaces are white. Text is dark slate (`--uui-gray-01` `#46535e`),
  headings near-black navy (`--uui-navy` `#262836`).
- **Primary interactive = teal** (`--uui-teal-dark` `#007585`) — links, primary
  buttons, active states, selected nav. Hover/active deepen to `#003c55`.
- **Signature red** (`#eb0017`) is a **brand accent used sparingly** — the logo, key
  brand moments, notification badges. It is **never** the default action colour.
- **Status** uses a strict semantic set (error/warning/success/information), each with a
  base / dark / background trio. Always via the status components, never recoloured by
  hand.
- **Data-viz** has its own dedicated 13-colour palette (aqua → teal → marine → cobalt →
  blue → plum → magenta → pink → red → orange → yellow → lime → green); used for chart
  series only, never UI chrome.
- **Two colour layers:** a raw palette (`--uui-teal-dark`, `--uui-gray-01`…) and a
  **semantic theme layer** (`--uui-theme-*`) that maps roles to palette values. Prefer
  the theme layer — it is what lets inverse/dark surfaces recolour automatically.

### Typography
- **Helvetica Now** family: Text (body), Display Bold (headings), Display Light (h4).
  A clean neutral grotesque — corporate, legible, unfussy.
- Type is **plain semantic HTML** (`<h1>`–`<h6>`, `<p>`), styled globally — there is no
  heading component. Scale: h1 40 / h2 28 / h3 24 / h4 24 light / h5 20 / h6 16 caps;
  body 16, with `.uui-large` 18 and `.uui-small` 14 etc. One `<h1>` per page.
- Headings are bold navy; body is slate grey; the only all-caps is the h6 eyebrow.

### Spacing & layout
- A single spacing scale (`--uui-spacing-*`): 2 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 64.
  Small gaps within a group (16), large gaps between sections (32–40), generous hero
  breathing room (64).
- **Generous whitespace.** Layout is calm and roomy, not dense. Pages are constrained
  to ~1240px (`--uui-page-width-large`) and centred.
- App shell = top `Header` + optional left `RailNavigation` + `PageContainer`. Grids and
  flex with `gap`; columns stack on narrow screens. Mobile-first, min 320px; headings
  shrink below 576px.

### Depth, borders & shape
- **Subtle elevation.** Cards carry their own white surface and a soft shadow
  (`--uui-container-shadow`); do not stack extra shadows. Some surfaces use only a 1px
  `--uui-gray-04` border (`--uui-border-base`).
- **Corner radii are small:** sm 2px, base 4px, md 8px, lg 12px. Buttons/inputs use the
  base/`md` radius; cards use `md`. No pill-shaped containers except chips/badges.
- **No gradients** as decoration, **no glassmorphism**, no heavy drop shadows. Flat,
  clean, bordered.

### Backgrounds & imagery
- Backgrounds are **solid** — white or light grey. No background images, textures,
  patterns or gradients in the app chrome. Dark sections use solid navy
  (`data-theme="inverse"`), e.g. the login marketing panel.
- Imagery, where used, is photographic and professional (corporate/architectural,
  cool-neutral) — but the system itself is largely image-light; data and content carry
  the screen. (No brand photography ships in this kit — supply your own.)

### Motion & states
- **Restrained motion.** Short, functional transitions (~150ms ease) on hover/colour
  changes. No bounces, no infinite/decorative loops, no parallax. Respect reduced-motion.
- **Hover:** buttons darken (teal → `#003c55`); ghost/secondary surfaces lighten to a
  grey tint; links underline and shift to the hover teal. Icon buttons get a light grey
  background.
- **Active/pressed:** deepen the colour (no shrink/scale tricks).
- **Focus:** a visible teal-light outline / ring for accessibility.
- **Disabled:** `--uui-disabled-opacity` (0.5), no pointer events.

### Transparency & blur
- Effectively **none** in chrome. Surfaces are opaque. The only translucency is subtle
  focus-ring shadows. No frosted/blur panels.

---

## ICONOGRAPHY

- **Production:** UUI ships a single first-party icon component, **`UuiIcon`**, with a
  fixed named set chosen via `type="…"` (e.g. `download`, `trash`, `search`,
  `chevron-down`, `bell`, `cog`, `check-circle`, `exclamation-triangle`, `file-pdf`).
  The names are **Font Awesome-style** (the set is FA-derived). Sizes: `2xs`…`2xl` /
  `inherit`; default colour is teal (`#007585`). The full valid name list is in
  `figma-make-kit/guidelines/components/icon.md`.
- **Rule:** never paste raw SVGs or pull icons from another library in production —
  always use `UuiIcon` with a name from the set. If an icon isn't in the set, pick the
  closest available name.
- **No icon font ships in this kit** (the source uses an internal sprite). For HTML
  artifacts here, the closest CDN substitute is **Font Awesome 6 Free**
  (`https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css`), because
  the `type` names map 1:1 to FA names. **This is a flagged substitution** — swap for the
  real icon font when going to production.
- **Logo:** rendered in production by **`<UuiLogo>`** (an official Aon SVG, sized via
  `--uui-logo-width`). The official Aon wordmark SVG is installed at
  `assets/aon-logo.svg` and reverses to white on dark (`data-theme="inverse"`) surfaces.
- **Emoji / unicode icons:** never used as iconography.

---

## Visual substitutions to flag (please replace for pixel parity)

1. **Helvetica Now fonts** — **fully self-hosted** from `/fonts` (uploaded): Text
   (body), Display Light / Regular / Bold (headings). Helvetica/Arial remain only as the
   ultimate fallback. No font substitution remains.
2. **Aon logo** — the official Aon wordmark SVG is installed at `assets/aon-logo.svg`
   (and in the UI kit). Production renders it via `<UuiLogo>`.
3. **Icons** — Font Awesome 6 Free stands in for `UuiIcon`. Provide the real icon font
   if exactness matters.

---

## Validation against the live Storybook

The plain-CSS recreations in `uui-components.css` were checked against
`reference/uui-storybook-components.json` (a generated dump of the real UUI Storybook,
v0.30.206, with each component's exact `cssProperties`). Corrections applied from that
pass:

- **Alerts & toasts** carry a **top** accent border (`--uui-banner-alert-border-top-color`), not a left border.
- **Tags** are plain tinted labels (no leading status dot).
- **Checkbox** border is 2px; **radio** checked state is a filled teal disc with a white centre.
- **Progress stepper** markers are 40px with a 4px connector line; the current step has a 4px ring.
- **Expansion panels** are a top/bottom-hairline list (no box or radius), not bordered cards.
- **Pagination** is teal text-links (current page in navy), not boxed buttons.
- **Breadcrumb** links are grey + underlined; the current page is teal/bold.
- **Popover/menu** uses the stronger UUI shadow (`0 2px 24px rgba(0,0,0,.33)`); **dialog** is 600px on a `gray-01 / 0.6` scrim.

`avatar`, `badge`, `kpi-bar`, `file-upload`, `hero-primary` are **documented kit
components** (in `figma-make-kit/guidelines/components/`) even though they are absent
from that particular web-component build — they are legitimate, not inventions.

---

## Index — what's in this project

| Path | What it is |
|---|---|
| `README.md` | This file — context, sources, content & visual foundations, iconography, index. |
| `colors_and_type.css` | The full `--uui-*` token contract (palette, semantic theme layer, type scale, spacing, radii, shadows) + base element styles for `h1`–`h6`, `p`, links. **Start here.** |
| `uui-components.css` | Plain-CSS recreations of UUI components (buttons, cards, inputs, tags, alerts, tabs, table, KPI bar, controls). |
| `assets/aon-logo.svg` | Official Aon wordmark SVG. |
| `preview/` | The Design System tab cards (type, colour, spacing, component, brand specimens). |
| `examples/` | **Full-page starter templates** to begin from — `multi-step-form.html` (header + vertical progress-stepper rail + nested conditional form) and `dashboard-cards.html` (header + breadcrumb + hero + card grid with slot placeholders). Copy one, swap the copy, fill the slots. |
| `reference/uui-storybook-components.json` | Generated dump of the live UUI Storybook (v0.30.206): 112 components with props, slots, **cssProperties** (exact token defaults) and examples. The authoritative source for component visuals — the recreations here were validated against it. |
| `ui_kits/claims-portal/` | **Interactive UI kit** — an Aon enterprise app (sign-in, dashboard, claims table, **reports/analytics**, intake form, settings). See its `README.md`. |
| `SKILL.md` | Agent-Skill manifest so this kit works in Claude Code / as a downloadable skill. |

### How to use this kit
- **Mocks / slides / prototypes:** link `colors_and_type.css` (+ `uui-components.css`),
  build with the tokens and component classes, copy assets out of `assets/`, and lean on
  the UI kit in `ui_kits/claims-portal/` for assembled patterns.
- **Production code:** treat this as the brief, then build with the real
  `@aonunited/react` package and `--uui-*` tokens — never hand-roll what UUI provides.
  See `figma-make-kit/CLAUDE.md` for install/setup.
