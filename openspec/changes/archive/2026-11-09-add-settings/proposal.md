# Proposal

## Why

`add-color-mode` lets the viewer follow the system's light or dark mode, and lets an author
force one with `app.mode`, but gives users no way to choose. A user who wants a dark map on a
light system, or the reverse, can't have it. The Apps panel already sits at the end of the icon
bar in most deployments and works even when the map fails, so it's the natural home for
viewer settings, starting with this one.

Builds on `add-color-mode`, which must be applied and archived first.

## What Changes

- **A Settings section, with an Appearance control.** System, Light or Dark. Choosing one
  applies at once, without a reload, and is remembered for the whole viewer site: every app
  opens in it until the user changes it. A "Use each app's default" link, shown once a choice
  is stored, forgets it.
- **The user's choice beats `app.mode`.** Precedence becomes: the user's choice, then
  `app.mode`, then the system. `app.mode` is now the starting mode, not a fixed one. The
  stored choice is applied before the first paint, so a user who chose Dark never sees a light
  page while the config loads.
- **The Apps button becomes "Apps and settings", or a Settings gear.** With other apps in the
  catalog, the button keeps the `apps` icon and is labelled "Apps and settings": the apps list,
  then the Settings section. With no other apps, no catalog, or `app.selectorVisible: false`, the
  button is a gear labelled "Settings", holding only the Settings section. The filter box for
  more than six apps narrows only the apps list.
- **`app.settingsVisible`** (default `true`) hides the Settings section. With it `false`, the
  button is exactly today's Apps button, or absent when there are no other apps.
- **Every app has a sidebar now.** A config with no panel components used to show no sidebar
  unless the Apps button was shown. It now shows the Settings button alone, unless
  `app.settingsVisible` is `false`.
- **Settings work when storage doesn't.** In a private window or with site data blocked, the
  control still changes the mode for this page; nothing is remembered.
- **Unchanged:** the apps list, detail pages, Copy link and Open work as they do. The basemap
  still doesn't change with the mode. The theme colors are the same in both modes.
- **Docs.** `docs/configuration.md` covers `app.settingsVisible`, the Settings section and the
  new precedence.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `app-selector`:
  - The button is shown in every app, as "Apps and settings" or "Settings" (renamed and
    changed from "The Apps button is shown when there are other apps").
  - A missing or unreadable catalog leaves the Settings button.
  - `app.selectorVisible` hides only the apps list; new `app.settingsVisible`.
  - The panel's heading and accessible name follow the button's label.
  - New: the Settings section and its Appearance control, the reset link, and how settings
    behave with the filter box, without storage, and when the map fails.
- `branding` (requirements added by `add-color-mode`):
  - `app.mode` sets the starting mode; the user's choice overrides it.
  - Before the config loads, the page uses the stored choice, or the system's mode.
  - New: the user's choice is remembered for the whole viewer site.
- `sidebar`:
  - With no panel components, the sidebar holds only the Apps and settings or Settings button,
    and is absent only when that button is.

## Impact

- **Code:**
  - `index.html`: a small inline script in `<head>` that applies the stored choice before the
    first paint.
  - New `src/settings/` module: the stored choice (read, write, forget), and the Settings
    section with its Appearance control.
  - `src/apps/AppsPanel.ts`: optional apps list plus the Settings section.
  - `src/apps/showSelector.ts`, `src/main.ts`: decide the button's icon, label and content.
  - `src/ui/theme.ts` (or `src/ui/mode.ts` from `add-color-mode`): resolve the mode as stored
    choice, then `app.mode`.
  - `src/config/validate.ts`, `src/config/types.ts`: `app.settingsVisible`.
  - `src/style.css`: Settings section spacing.
- **Docs:** `docs/configuration.md`.
- **Tests:** no new or updated tests. Checks are named manual checks in the dev server.
- **Dependencies:** none. Uses `calcite-segmented-control` from Calcite 5.2.
