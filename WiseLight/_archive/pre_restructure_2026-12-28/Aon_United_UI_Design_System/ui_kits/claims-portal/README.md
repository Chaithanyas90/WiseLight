# Claims Portal — UUI UI kit

A high-fidelity, interactive recreation of a typical **Aon enterprise application**
built with the United UI (UUI) design system. It is the canonical product surface the
kit's own composition examples describe (app shell + dashboard + data table + intake
form + settings). These are **cosmetic recreations** of the real `@aonunited/react`
components using the `--uui-*` token contract — not production code.

## Run it

Open `index.html`. You land on the **sign-in** screen → click **Sign in** (any
credentials) → the app shell loads. Navigate with the left rail:

- **Dashboard** — hero, caution alert, KPI bar, a bar chart and a status card.
- **Claims** — searchable / filterable data table with status tags, a row **action menu**, a confirm **dialog** and **toasts**, plus pagination.
- **Reports** — analytics screen: KPI sparkline cards, a segmented range control, an area chart, a donut, and a stacked bar chart (all using the data-viz palette).
- **New claim** — a validated intake form with a **progress stepper** and **file upload** (try submitting empty to see error states).
- **Settings** — tabbed profile / notification preferences (radios, switches, expander).

Clicking the account icon (top-right) signs you back out.

## Files

| File | What it holds |
|---|---|
| `index.html` | Entry point — loads React 18 + Babel, the CSS, and the JSX below. |
| `primitives.jsx` | UUI primitives: `Button`, `IconButton`, `Card`, `Tag`, `Badge`, `Chip`, `Field`, `Input`, `SearchInput`, `Select`, `Checkbox`, `Radio`, `Switch`, `Alert`, `KpiBar`, `Tabs`, `Icon`. |
| `shell.jsx` | App shell: `Header`, `RailNav`, `Hero`, `Login`. |
| `screens.jsx` | `DashboardScreen`, `ClaimsScreen`, `IntakeScreen`, `SettingsScreen` + sample data. |
| `primitives2.jsx` | Extended primitives: `Avatar`, `AvatarGroup`, `ButtonTabs`, `Dialog`, `ToastStack`, `ActionMenu`, `ProgressStepper`, `Spinner`, `FileUpload`, `ExpansionPanel`. |
| `reports.jsx` | `ReportsScreen` + chart components (`Donut`, `AreaChart`, `StackedBars`, `Sparkline`). |
| `app.jsx` | Controller — login gate + rail-driven screen switching. |
| `colors_and_type.css`, `uui-components.css` | Copies of the root token + component stylesheets. |
| `kit.css` | Kit-only layout (shell, rail, hero, login). |
| `aon-logo.svg` | Stand-in wordmark (see caveat below). |

## How this maps to real UUI

Each primitive corresponds to a real component — build production UI from
`@aonunited/react`, not from these:

| Kit primitive | Real component |
|---|---|
| `Button` / `IconButton` | `UuiButton` (`variant="prominent\|default\|subtle\|text\|ghost\|icon"`) |
| `Card` | `UuiCard` (`variant="big\|small\|nopadding"`) |
| `Field` + `Input` | `UuiInputTitle` + `UuiInput` + `UuiInputError` / `UuiInputDescription` |
| `Select` | `UuiSingleSelect` + `UuiSingleSelectOption` |
| `Checkbox` / `Radio` / `Switch` | `UuiCheckbox` / `UuiRadiobutton` / `UuiSwitch` |
| `Tag` / `Badge` / `Chip` | `UuiTag` / `UuiBadge` / `UuiFilterchip` |
| `Alert` | `UuiAlert` (`type` × `variant`) |
| `KpiBar` | `UuiKpiBar` + `UuiKpiBarItem` |
| `Tabs` | `UuiTabs` + `UuiTab` + `UuiTabPanel` |
| `Header` / `RailNav` / `Hero` | `UuiHeader` / `UuiRailNavigation` / `UuiHeroPrimary` |
| table markup | `UuiTable` (data-driven `columns`/`data` props in production) |

## Caveats / substitutions

- **Icons** use **Font Awesome 6 Free** via CDN. UUI's `UuiIcon` uses an internal
  FA-style set whose `type` names map 1:1 to FA names (e.g. `download`, `trash`,
  `chevron-down`). Closest available substitute; swap for the real icon font when
  wiring to production.
- **Logo** is a text stand-in (`aon-logo.svg`). Production renders `<UuiLogo>` (an
  official SVG). Replace with the real asset.
- **Fonts** fall back to a Helvetica/Arial stack (the same fallback UUI uses when the
  Aon Helvetica Now CDN is unreachable). Provide the real font files for pixel parity.
