# Design

## Context

- **Calcite 5.2.1 colors** (`@esri/calcite-components/dist/cdn/main.css`): every
  `--calcite-color-*` token is written as `light-dark(<light>, <dark>)`, such as
  `--calcite-color-background: light-dark(#f7f7f7, #212121)`. Which value applies depends on
  the element's `color-scheme`. The mode classes only set that property:
  - `:root` → `light`
  - `.calcite-mode-light` → `light`
  - `.calcite-mode-dark` → `dark`
  - `.calcite-mode-auto` → `light dark`, which follows the system's `prefers-color-scheme`
- **Map components 5.2**: `@arcgis/map-components/dist/cdn/main.css` has no mode rules of its
  own. Its components use Calcite tokens. `color-scheme` and custom properties inherit into
  shadow DOM, so `arcgis-*` elements follow the class on an ancestor. Esri's 5.x dark-mode
  tutorial toggles only `calcite-mode-dark` (plus a basemap, which this change doesn't touch).
  The viewer doesn't import `@arcgis/core/assets/esri/themes/*/main.css`.
- **The viewer's own CSS** (`src/style.css`): every color is a Calcite token, the theme's
  `--viewer-theme-*` properties, or a black shadow. The page background is
  `var(--calcite-color-background)` on `html, body`.
- **Startup** (`src/main.ts`): load the config, validate it, set `document.title`, then
  `applyTheme(shell, theme)` "before anything themed is created", then create the map, title
  box and sidebar. Config errors are shown as `calcite-notice`s in `#notices`, inside the
  `calcite-shell` in `index.html`.
- **Opening another app** is a full page load (`location.assign(appUrl(name))` in
  `src/apps/AppsPanel.ts`), so no mode state carries over between apps.

## Goals / Non-Goals

**Goals:**
- Mode comes from CSS alone: a class on `<html>`. No `matchMedia` listener and no per-component
  setup.
- One place sets the forced mode, at the same point in startup as the theme.

**Non-Goals:**
- Choosing or swapping a basemap for the mode (decided out of scope, proposal).
- A control for users to switch modes, or remembering a per-browser choice.
- Per-mode theme colors (`app.theme.color` stays one color).
- Showing other apps' modes in the Apps panel. Tiles are drawn in the current app's mode.

## Decisions

### D1. The mode class goes on `<html>`, and starts as `calcite-mode-auto` in `index.html`
- `<html class="calcite-mode-auto">` in `index.html` means the first paint, the loading state
  and every startup notice (including config errors) already match the system, before any
  script runs.
- `<html>` rather than `calcite-shell`: the page background is set on `html, body`, and
  `color-scheme` on the root also gives the browser's scrollbars and form controls the right
  mode.
- **Alternative:** add the class from script after the config loads. Rejected: every load on a
  dark system would show a light page until the config arrived.

### D2. `applyMode(mode)` swaps the class before anything themed is created
- A small function (in `src/ui/theme.ts` next to `applyTheme`, or its own `src/ui/mode.ts`)
  removes the three `calcite-mode-*` classes from `document.documentElement` and adds
  `calcite-mode-<mode>`.
- `main.ts` calls it right after validation, beside `applyTheme`, before `createMap`, the title
  box and the sidebar. A forced mode therefore takes effect before they are drawn. For
  `"auto"` it changes nothing visible, but it keeps the class set from one place.
- If validation fails, `applyMode` isn't called, and the page stays in `auto` (D1).

### D3. `app.mode` is its own setting, not part of `app.theme`
- `app.theme` requires `color`, and `src/apps/listing.ts` and `src/apps/tile.ts` treat "has a
  theme" as "has a tile color". Putting the mode inside the theme would mean making `color`
  optional and changing both of those, to support a setting that has nothing to do with brand
  colors.
- Validation goes in `validateConfig` with the other `app.*` scalars. A non-string or a string
  other than the three values is an error: `Expected "auto", "light" or "dark".`
- `ViewerConfig.app.mode: ColorMode` (`"auto" | "light" | "dark"`), always set. `DEFAULTS.app`
  gets `mode: "auto"`.

### D4. The theme stays mode-independent
- `applyTheme` and the `--viewer-theme-*` rules are unchanged. A brand color is chosen by the
  author for both modes, and its contrast check compares only the text color with the bar
  color, neither of which depends on the mode.
- Unthemed surfaces (title box, icon bar, its edge, app tiles, app detail text) already use
  `foreground-*` / `text-*` tokens, so they follow the mode with no CSS change.

## Risks / Trade-offs

- [SDK view chrome may not follow the mode: popup, attribution, the Search suggestion menu,
  Sketch's toolbar] → Check each in dark mode on the dev server (task 3). If one stays light,
  record it and decide then. Don't import `@arcgis/core`'s dark theme CSS: it applies one fixed
  mode and would break `auto`.
- [Existing deployments turn dark for dark-system users without a config change] → It's the
  intended default. The docs say so, and `"app.mode": "light"` brings back the old look for an
  app.
- [Dark chrome over a light basemap such as the shipped `arcgis/streets`] → Author's choice.
  The docs suggest a neutral basemap (such as `arcgis/light-gray` or `arcgis/dark-gray`) for an
  app that forces a mode.
- [Sketch's "Black" swatch (`#1a1a1a`) on a dark panel (`#2b2b2b`) is hard to see] → Check it
  in dark mode. If it's unreadable, give swatches a border from `--calcite-color-border-1`. The
  color itself is map content and stays.
- [A themed bar in a light brand color on a dark page] → Unchanged from today on a dark
  basemap. The author picks the color.

## Migration Plan

- No config needs to change. An app that should keep the old look sets `"app.mode": "light"`.
- Rollback: revert the change. Configs that set `app.mode` would then get no warning, since
  unknown `app` keys aren't checked.
