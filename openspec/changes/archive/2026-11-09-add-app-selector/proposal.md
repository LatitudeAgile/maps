# Proposal

## Why

A deployment can already hold several configs, each opened by name from the URL. Users
can't see which ones exist or move between them without editing the URL. Treating each config
as an app, and listing those apps in the sidebar, lets one deployment serve several focused
viewers (parcels, parks, utilities) that users can browse and switch between. It should feel
like an app store: each app shows an icon, a title and a short description.

## What Changes

- **BREAKING: configs are apps, in an `apps/` folder.**
  - The URL parameter `?config=<name>` becomes `?app=<name>`, and loads `apps/<name>.json`.
  - The served folder `config/` becomes `apps/` (`public/apps/`, `dist/apps/`).
  - The default app, loaded with no parameter, is `apps/default.json` instead of
    `config/viewer.json`. `?app=default` opens the same app.
  - There are no aliases. `?config=` is ignored, so the default app opens, and the old paths are
    not read. The project is pre-release.
  - A sketch saved in the default app was kept under the config name `viewer`. It is now under
    `default`, so sketches saved there before this change no longer show.
- **App catalog.** A new optional file, `apps/index.json`, lists in order the app names to
  offer: `{ "apps": ["default", "county", "parks"] }`. Without the file, the viewer behaves as it
  does today. Invalid or duplicate names are skipped with a console warning. A catalog that can't
  be read is ignored with a console warning, except a 404, which is silent.
- **Apps describe themselves.** Each config's `app` block gains three optional listing keys:
  - `summary`: one line shown under the app's title.
  - `description`: plain text, with blank lines separating paragraphs.
  - `icon`: a Calcite icon name, default `map`.

  The app's icon is drawn on a rounded tile in its `app.theme.color`, or in a neutral color
  when the app has no theme. The current config's new keys are validated like other `app`
  settings.
- **Built-in Apps button.** When the catalog lists at least one app other than the current one,
  the sidebar's icon bar shows an Apps button (`apps` icon) at the end of the bar. That's the
  bottom of the bar on wide screens and the left end of the phone bottom bar. It opens an Apps
  panel and behaves like any panel: toggling, switching, the close button, Escape, keyboard and
  screen-reader access all work the same. `app.selectorVisible: false` hides the button in that
  app, for kiosk-style apps.
- **Apps panel.** It shows a list with one row per catalog app, in catalog order. Each row has
  the icon tile, title and summary. Its end shows an Open action, or a "Current" chip for the
  app in use.
  - Activating a row opens a detail page with a back button. The page shows a large icon tile,
    the title, the summary, an Open button, the full description and a Copy link button.
  - A row shows as loading until its config has been read. A row whose config can't be read,
    or has no `app.title`, shows as unavailable, and its detail page says why.
  - A filter box appears when the catalog has more than 6 apps.
- **Opening an app** goes to `?app=<name>`, or to the bare page for the `default` app, and
  reloads the page. The browser's Back button returns to the previous app.
- **Listings load in the background.** The catalog is fetched alongside the config, so the
  bar's layout is settled from the first paint. The other apps' configs are fetched in parallel
  once startup finishes, or as soon as the Apps panel opens if that comes first, and only their
  `app` block is read.
- **Sidebar rule change.** A config with no panel components gets an icon bar holding only the
  Apps button when the button is shown. Previously such a config had no sidebar at all.
- **Sample.** The repo ships `apps/index.json` and a second sample app, so the selector shows in
  the default deployment.
- **Docs.** `docs/configuration.md`, `docs/custom-components.md`, and `README.md`
  describe the `apps/` folder, `?app=`, the catalog and the new `app` keys.

## Capabilities

### New Capabilities

- `app-selector`: the app catalog file, each app's listing settings, when the Apps button is
  shown, and the Apps panel. The panel covers rows, loading and unavailable states, the detail
  page, filtering, copying links, and opening an app.

### Modified Capabilities

- `sidebar`: "The sidebar lists panel components" changes. With no panel components, a sidebar
  is still shown when the Apps button is shown, holding only that button.
- `viewer-config`: the startup file is `apps/default.json`; a URL chooses another with `?app=`
  and `apps/<name>.json`; the unreadable-config scenario uses the new path.
- `map-sketches`: sketches are kept per app name (`?app=`) instead of per `?config=` name.

## Impact

- **Code:**
  - `src/config/load.ts`:
    - the `app` parameter, the `apps/` folder and the `default` name;
    - loading a config by name;
    - loading the catalog.

    The module folder `src/config/` keeps its name.
  - `src/config/types.ts` and `src/config/validate.ts`: the new `app` keys.
  - New `src/apps/` module for:
    - parsing the catalog;
    - reading an app's listing from its raw config;
    - drawing the icon tile;
    - building the Apps panel's list and detail pages;
    - building app URLs.
  - `src/sidebar/createSidebar.ts`: an optional built-in end panel that doesn't take part in
    `fill`, and building a bar with zero panel slots.
  - `src/components/sketch/SketchPanel.ts`: its storage key follows the app name.
  - `src/main.ts`: fetch the catalog with the config, pass the Apps panel to the sidebar, and
    start listing fetches after startup.
  - `src/style.css`: icon tile and detail page layout.
- **Config:**
  - `public/config/viewer.json` moves to `public/apps/default.json` and gains listing keys.
  - New `public/apps/index.json` and one new sample app, `public/apps/field-notes.json`.
- **Docs:** `docs/configuration.md`, `docs/custom-components.md`, `README.md`.
- **Dependencies:** none new. Uses Calcite 5.2 `calcite-flow`, `calcite-flow-item`,
  `calcite-list`, `calcite-list-item`, `calcite-chip`, `calcite-icon` and `calcite-button`.
- **Compatibility:**
  - **Breaking for deployments and links.** Move `config/*.json` to `apps/`, rename
    `viewer.json` to `default.json`, and change `?config=` links to `?app=`.
  - Sketches saved in the default app before the change no longer show.
  - Deployments without `apps/index.json` otherwise behave as before, apart from one extra
    request for that file at startup.
