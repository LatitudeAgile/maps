# Design

## Context

- **After `add-color-mode`** (applied first): `<html class="calcite-mode-auto">` in
  `index.html`; `applyMode(mode)` swaps the `calcite-mode-*` class on `document.documentElement`;
  `main.ts` calls it with `config.app.mode` beside `applyTheme`, before `createMap`.
- **The Apps button today** (`src/main.ts`): the catalog is awaited before the sidebar is built,
  so the bar never changes after first paint (add-app-selector D2). `showSelector(catalog,
  currentName, selectorVisible)` decides whether there's an `end` panel; if so, it is
  `{ id: ":apps", heading: "Apps", icon: "apps", element: createAppsPanel({ directory }) }`.
  `createSidebar` returns `undefined` with no slots and no `end`.
- **`createAppsPanel`** (`src/apps/AppsPanel.ts`): a `calcite-flow`. Its list page holds one
  `calcite-list`. With more than six apps, the list's own `filterEnabled` filters its items.
  Detail pages are pushed onto the flow and removed on Back.
- **Calcite 5.2.1** has `calcite-segmented-control` / `-item` and `calcite-link`. Whether the
  segmented control takes its accessible name from a `label` property or needs a wrapping
  `calcite-label` is **unverified** (task 3.1).
- **Storage:** sketches are already stored in `localStorage` per config. Nothing is stored
  per site yet.

## Goals / Non-Goals

**Goals:**
- One function decides the button's icon, label and content, from the catalog and the two
  `app.*Visible` settings, and is the only place the table in the specs is implemented.
- The stored choice is read in exactly two places: the pre-paint script, and the settings
  module that everything else uses.

**Non-Goals:**
- Syncing a change to other open tabs (the `storage` event). Other tabs pick it up when they
  reload.
- Settings other than Appearance. The section is built to take more, but none are planned here.
- A way for authors to lock the mode.

## Decisions

### D1. The stored choice: one key per viewer site, read and written in `src/settings/`
- `src/settings/modeChoice.ts` exports `readChoice(): ColorMode | undefined`,
  `storeChoice(mode)` and `forgetChoice()`. Each wraps storage in `try/catch`. A failed write
  or delete is ignored: the mode still applies for this page.
- Stored values are `"auto"`, `"light"` and `"dark"`. System is stored as `"auto"`, which
  differs from "nothing stored": a stored `"auto"` overrides an app's forced `app.mode`. Any
  other value reads as `undefined`.
- **Key:** `arcgis-sidebar-viewer:mode:` plus the page's directory path,
  `new URL(".", location.href).pathname`. `?app=` links share the directory, so every app of
  one deployment shares the key. Deployments at `/maps/` and `/ops/` get separate keys.
- **Alternative:** key on Vite's `BASE_URL`. Rejected: the pre-paint script (D2) would need
  `%BASE_URL%` substitution in `index.html`. The page directory is the same for a normal
  deployment, and both places can compute it the same way.

### D2. A classic inline script in `<head>` applies the stored choice before first paint
- About six lines: compute the key as in D1, read it in `try/catch`, and if the value is one of
  the three, replace `calcite-mode-auto` on `<html>` with `calcite-mode-<value>`. It is a
  classic (non-module) script, so it runs before the body is parsed.
- It duplicates D1's key and value rules. Both carry a comment naming the other.
- **Alternative:** apply it in `main.ts`. Rejected: that runs after the module graph loads, so
  a stored Dark on a light system would show a light page first.
- Vite leaves classic inline scripts in `index.html` as they are, in dev and in the build. This
  is **unverified** for this project's Vite version (task 1.2).

### D3. Mode is resolved as stored choice, then `app.mode`
- In `main.ts`, the `applyMode(config.app.mode)` call from `add-color-mode` becomes
  `applyMode(readChoice() ?? config.app.mode)`. That runs after the config loads, so a forced
  `app.mode` with nothing stored still applies before the map, title box and sidebar.
- A stored choice that matches the pre-paint class makes this a no-op.

### D4. One function decides the button
- `showSelector` becomes `endButton(catalog, currentName, { selectorVisible, settingsVisible })`.
  It returns `{ apps: boolean, settings: boolean }`, or `undefined` when both are false:
  - `apps` keeps today's rule: there is another app, and `selectorVisible` is true.
  - `settings` is `settingsVisible`.
- `main.ts` maps that to the `end` panel:
  - apps and settings → `apps` icon, "Apps and settings"
  - apps only → `apps` icon, "Apps" (today's button)
  - settings only → `gear` icon, "Settings"
- The id stays `":apps"`, so panel switching and Escape handling are unchanged.
- `AppDirectory` and the listing loads are created only when `apps` is true, so a
  settings-only deployment makes no catalog-listing requests. Catalog loading itself is
  unchanged.

### D5. The panel: apps list, then the Settings section, outside the list
- `createAppsPanel({ directory?, settings? })` keeps one `calcite-flow` and one list page:
  - With `directory`: the `calcite-list` and its rows, as today.
  - With `settings`: the Settings section from `src/settings/SettingsSection.ts`, appended to
    the list page after the list, not inside it. The list's filter therefore never touches it.
- In the combined panel, the section starts with a "Settings" heading. In the Settings-only
  panel, the panel heading already says so, and the section has no heading of its own.
- Detail pages cover the list page, settings included, as they cover the list today.
- **Alternative:** a "Settings" row that pushes a settings page. Rejected for now: it hides a
  single control behind an extra step. Revisit if Settings grows.

### D6. The Appearance control
- `calcite-segmented-control`, full width, with three items: System (`auto`), Light, Dark. Its
  value starts as `readChoice() ?? config.app.mode`.
- On `calciteSegmentedControlChange`: `storeChoice(value)`, `applyMode(value)`, show the reset
  link.
- The reset link is a `calcite-link`, "Use each app's default", shown only while a choice is
  stored. Activating it calls `forgetChoice()`, `applyMode(config.app.mode)`, sets the control
  to `config.app.mode`, hides the link, and moves focus to the control.
- "A choice is stored" is tracked in memory from page load (`readChoice() !== undefined`) and
  updated by the two actions. When storage fails, the link still shows after a pick and still
  resets this page.

### D7. `app.settingsVisible`
- Validated in `validateConfig` like `app.selectorVisible`. Default `true` in `DEFAULTS.app`,
  always set on `ViewerConfig.app`.

### D8. Sidebar insets apply in the frame the bar appears
- Found while checking "Only the Settings button": `trackSidebarInsets` measured in the
  animation frame after its `ResizeObserver` fired, so for one or two frames after the bar was
  laid out, the title box was drawn at its old position, under the bar. Every configuration did
  this, the shipped default included.
- Now the observer's callback measures and applies the insets itself. It runs after layout and
  before paint, so the title box, corner components and view padding move in the same frame
  the bar appears or changes size. Other triggers (sidebar state, transitions, window resize,
  the layout switch) still measure on the next frame.

## Risks / Trade-offs

- [Settings sit below a long apps list, so with many apps the user has to scroll to reach them]
  → The filter box appears above six apps. If this proves awkward, switch to D5's alternative
  (a Settings row with its own page). Specs would change only in where the section sits.
- [Every deployment gets a new icon in the bar, which matters most in the phone bottom bar]
  → Intended. `app.settingsVisible: false` removes it.
- [The pre-paint script and `modeChoice.ts` could drift apart] → Same key expression, a
  comment in each naming the other, and task 1.3 checks they agree.
- [Calcite's segmented-control labelling API] → Check in task 3.1 before relying on a `label`
  property. Wrap it in a `calcite-label` if needed.
- [A stored System choice overrides an author's forced `app.mode`] → Intended (user's choice
  wins). The reset link brings back each app's default.

## Migration Plan

- No config needs to change. Deployments that want today's sidebar exactly set
  `"app": { "settingsVisible": false }`.
- Apply and archive `add-color-mode` first: this change's `branding` delta renames and
  modifies requirements that change adds.
