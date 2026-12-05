# Tasks

No automated tests are written or run in this change. Each task is verified with
`npm run check` and the named behavior in the browser on the dev server (`npm run dev`).
Temporary configs used for checks live in `public/config/` locally and aren't committed. Results
go in `notes.md` in this change.

Groups 1–6 were built with the names `?config=`, `config/`, `viewer.json` and `config/apps.json`.
Group 7 renames them (design D12), and its names replace those paths wherever groups 1–6 give
them.

## 1. Catalog loading (`app-selector`: "The app catalog lists apps by config name", "A missing or unreadable catalog changes nothing else"; design D1, D2)

- [x] 1.1 In `src/config/load.ts`, factor the fetch-and-parse steps of `loadConfig` into one helper. Add `loadNamedConfig(name, options)` and keep `loadConfig()` behavior and messages the same. Verify: `npm run check` passes, and the shipped config and a `?config=nothere` 404 show the same results and messages as before.
- [x] 1.2 Add `src/apps/catalog.ts` with `parseCatalog(raw)` and `loadCatalog(options)`:
  - kept names in order, with one warning per invalid or repeated name;
  - a 404 is no catalog, silently;
  - any other failure, bad JSON, or a missing `apps` array is no catalog, with one warning naming the URL and the reason.

  Verify: `npm run check` passes.
- [x] 1.3 In `src/main.ts`, start `loadCatalog()` together with `loadConfig()`, log its warnings, and await it just before `createSidebar`. Verify on the dev server:
  - "No catalog": no `apps.json`, no warning.
  - "Malformed catalog": a trailing comma, one warning naming the URL.
  - "Invalid and repeated names": warnings logged, with the parsed result logged temporarily, and no request for `../secrets` in DevTools Network.
- [x] 1.4 Add an "Apps" section to `docs/configuration.md`. It covers:
  - the catalog file, its format and name rule;
  - what happens when it's missing or invalid;
  - that `?config=apps` isn't a viewer config.

  Verify: the example in the doc, copied to `public/config/apps.json`, loads without warnings.

## 2. Listing settings (`app-selector`: "App listing settings are validated", "An app can hide the Apps button"; design D10)

- [x] 2.1 Add `summary?`, `description?`, `icon?` and `selectorVisible` (default `true`) to the app settings in `src/config/types.ts` and `DEFAULTS`. Validate them in `src/config/validate.ts`, with errors by path. Verify: `npm run check` passes. On the dev server:
  - "Invalid summary" shows the `app.summary` error;
  - "Wrong type" for `selectorVisible` shows its error;
  - "Valid listing settings" starts normally.
- [x] 2.2 Document `app.summary`, `app.description`, `app.icon` and `app.selectorVisible` in `docs/configuration.md` (Settings table and the Apps section). Note that descriptions are plain text, with blank lines as paragraphs. Verify: every key in the doc matches `validate.ts` by name and default.

## 3. Apps button in the sidebar (`app-selector`: "The Apps button is shown when there are other apps", "The Apps panel behaves like a sidebar panel"; `sidebar`: "The sidebar lists panel components"; design D3, D4)

- [x] 3.1 Extend `createSidebar` with an optional `end` panel (`id ":apps"`, heading "Apps", icon `apps`, element, `onOpen`). Put its action in the action bar's `actions-end` slot, register it in the same actions, panels and components maps, and keep `fill` to `slots` only. Return `undefined` only with no slots and no `end`. Verify: `npm run check` passes.
- [x] 3.2 In `src/main.ts`, apply the show rule from D3: another catalog name besides the current one, and `selectorVisible !== false`. Pass `end` with a placeholder element. Verify these on the dev server:
  - "Apps button on a wide screen" at 1280×800;
  - "Only the current app listed";
  - "Current app not in the catalog";
  - "Button hidden";
  - "Only the Apps button", with a temporary config whose components are all in corners: the title box and the map's center are clear of the bar from the first paint;
  - "No panel components", with no catalog: no bar.
- [x] 3.3 Check D4's unverified points at 375×667 and 1280×800:
  - "Apps button on a phone": the button is at the left end and the first panel is rightmost.
  - Arrow keys reach the Apps button in both layouts, and Left/Right move the way they point on the phone.

  If either fails, apply D4's fallback: the last action in the default slot, pushed to the end with an auto margin. Record which case held in `notes.md`.
- [x] 3.4 Verify these on the dev server:
  - "Open and switch";
  - "Escape", with focus returned to the Apps button;
  - "Keyboard", using the screen reader's announcement or the accessibility tree in DevTools for the name and expanded state.

  Also confirm the themed bar still draws solid with the Apps panel open, and that map padding and insets track the Apps panel at both widths.

## 4. Apps list (`app-selector`: "The Apps panel lists the catalog's apps", "App icons are tiles in the app's theme color", "Listings load without slowing startup", "An app that can't be read is shown as unavailable", "Opening an app loads its config", "The Apps panel works when the map fails"; design D5, D6, D7, D9)

- [x] 4.1 Add `src/apps/`:
  - `readListing(raw)`, the lenient reader for `app.title`, `summary`, `description`, `icon` and `theme`, using `validateTheme` with throwaway lists;
  - `AppDirectory`, with its loading, ready and unavailable entries and a `load()` that runs once;
  - `createAppTile(listing, size)`;
  - `appUrl(name)`.

  Add the `.app-tile` styles to `src/style.css`. Verify: `npm run check` passes.
- [x] 4.2 Build the list page as in D6: a `calcite-flow` with a list item per entry, holding the tile, label and description, a "Current" chip, and an Open action that calls `location.assign(appUrl(name))`. Rows are updated in place as entries change. Replace the placeholder from 3.2 with it. Check D6's unverified `calciteListItemSelect` behavior: a row click fires it, and the Open action doesn't. Use D6's fallback if needed and record the result in `notes.md`. Verify: `npm run check` passes. On the dev server, check "Rows", "No summary", "Themed tile" and "Default tile".
- [x] 4.3 In `src/main.ts`, call `directory.load()` after `fill(panels)` and on the `!map` early exit, and from the end panel's `onOpen`. Verify on the dev server with the slow-layer config and DevTools Network:
  - "No requests during startup";
  - "Opened early": rows show "Loading…" and then fill without reordering;
  - each config is requested at most once, even when the panel is opened and closed several times.
- [x] 4.4 Verify on the dev server:
  - "Config missing", with a catalog entry with no file: the warning has its URL and the 404;
  - "Other settings invalid";
  - "Invalid listing value";
  - "Open from a row";
  - "Back to the previous app": back to the bare URL;
  - "Map fails": with DevTools request blocking on the `arcgis-map` module or an invalid basemap setup that stops map creation, the panel still lists both apps and opens parks.

## 5. Detail page, Copy link and filter (`app-selector`: "An app's row opens its details", "An app's link can be copied", "Many apps can be filtered"; design D6, D8)

- [x] 5.1 On row select, push the detail `calcite-flow-item`. It holds the 72 px tile, the title, the summary, an "Open app" button, an About section with `textContent` paragraphs split on blank lines, and Copy link. It has the current-app note and the unavailable notice as D8 describes. Back pops the item and focuses its row. Closing the Apps panel removes it. Verify: `npm run check` passes. On the dev server, check:
  - "Detail page";
  - "Markup shown as text";
  - "Back";
  - "Unavailable details";
  - "Current app details";
  - that reopening the panel after closing it on a detail page shows the list.
- [x] 5.2 Add Copy link: `navigator.clipboard.writeText(appUrl(name))`, shown only when the clipboard is available, with the "Link copied" / "Couldn't copy" label for 2 s. Verify "Copy link" on the dev server by pasting the clipboard into the address bar, which opens the parks app.
- [x] 5.3 Turn on `filterEnabled` with `filterProps: ["label", "description"]` and a "No apps match" `filter-no-results` slot when there are more than 6 names. Verify "Filter" with a temporary 8-entry catalog, "Few apps" with 3, and that typing a word no app has shows "No apps match".

## 6. Sample apps and integration (design D11)

- [x] 6.1 Add `public/config/apps.json` listing `viewer` and `field-notes`. Add `public/config/field-notes.json`, with its title, summary, description, `pencil` icon and a different theme color, plus Search, Sketch and Layers panels and the sample layer. Add a summary, a description and the `map` icon to `viewer.json`. Verify on the dev server that both apps load with no config warnings and that each lists the other.
- [x] 6.2 In `README.md`'s Configure section, say that the shipped `apps.json` and `field-notes.json` are samples to replace, and link to the Apps section of `docs/configuration.md`. Verify: the links resolve.
- [x] 6.3 Integration check on the dev server with the shipped configs, keyed and keyless, at 1280×800 and 375×667:
  - panels and the Apps panel open, switch and close;
  - keyboard access (one Tab stop, the arrow keys, Escape);
  - the phone bar order;
  - the themed bar;
  - opening each app and returning with Back;
  - sketches drawn in one app don't appear in the other.

  Record the results in `notes.md`. Run `npm run build` and confirm `dist/config/apps.json` and `dist/config/field-notes.json` are present.

## 7. Rename to apps (`viewer-config`: "Config is loaded at startup from a deployable file", "Unreadable config is reported", "An alternate config can be chosen by URL"; `map-sketches`: "Sketches are kept in the browser for each config"; `app-selector` paths; design D12)

- [x] 7.1 In `src/config/load.ts`:
  - set `DEFAULT_CONFIG_NAME` to `"default"`;
  - read the `app` parameter;
  - resolve configs as `apps/<name>.json`;
  - have the parameter error name `app`, with the example `?app=county`.

  In `src/apps/catalog.ts`, set the catalog path to `apps/index.json`. In `src/apps/tile.ts`, have `appUrl` write `?app=`. Update the comments that name the old paths. Verify: `npm run check` passes, and a grep of `src/` finds no `?config=`, `config/` path or `"viewer"` default outside imports from `src/config/`.
- [x] 7.2 Move `public/config/` to `public/apps/`:
  - `viewer.json` becomes `default.json`, with its description pointing at `apps/default.json`;
  - `apps.json` becomes `index.json`, listing `default` and `field-notes`;
  - `field-notes.json` stays, with its description pointing at `apps/index.json`.

  Verify on the dev server:
  - "Default config file is used";
  - "Default app by name";
  - "Named config" (`?app=field-notes`);
  - "Named config missing";
  - "Path or URL rejected";
  - "Old parameter ignored", checked against DevTools Network.
- [x] 7.3 Update the docs to `?app=`, `apps/`, `apps/default.json` and `apps/index.json`:
  - `docs/configuration.md`, including a short "Moving from `config/`" note and the `?app=index` caveat;
  - `README.md`;
  - `docs/custom-components.md`.

  Verify: a grep of `docs/` and `README.md` finds `?config=` and `config/viewer.json` only in that migration note.
- [x] 7.4 Re-check on the dev server under the new names:
  - the Apps panel's "Rows", "Open from a row" (`?app=field-notes`), "Back to the previous app" (bare URL) and "Copy link" (`?app=` in the clipboard);
  - the map-sketches "Another config" scenario: a sketch in the default app isn't in Field Notes, is back in the default app, and is stored under `viewer:sketches:default`.

  Run `npm run build` and confirm that `dist/apps/` holds `default.json`, `index.json` and `field-notes.json`, and that `dist/config/` is gone. Record the results in `notes.md`.

## Workflow follow-up

- Archive the change once the manual checks are recorded in `notes.md`.
