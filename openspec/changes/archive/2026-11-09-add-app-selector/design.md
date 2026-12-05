# Design

## Context

- **Config selection** (`src/config/load.ts`):
  - Before this change, `configName(search)` returned the default `viewer` name, a validated
    `?config=` name, or `undefined`. D12 renames these to `default`, `?app=` and `apps/`.
  - `loadConfig()` fetches the chosen config with `cache: "no-cache"`. It never throws: a
    failure is a message that names the URL and the reason.
  - Both are written around the page's own config. Nothing loads a config by name for any other
    purpose.
- **Startup** (`src/main.ts`): load → validate → theme, credentials, proxy → `createSidebar`
  (before the map) → `createMap` → `trackSidebarInsets` → title box → layers → components →
  `sidebar.fill`. On the `!map` early exit, `fill([])` runs instead.
- **Sidebar** (`src/sidebar/createSidebar.ts`):
  - It returns `undefined` for zero slots.
  - Each slot is a `calcite-action` in the action bar plus a closable `calcite-panel`, driven by
    `SidebarState` (string ids).
  - The same file also handles the wide/narrow layout switch, the phone bar's right-to-left
    order with mirrored arrow keys, Escape, and `aria` expanded state.
  - `fill` puts components into their panels once.
  - Component ids use the same 1–64 character name rule as config names, so any plain name
    could collide with a component id.
- **Theme helpers** (`src/ui/theme.ts`, `src/config/theme.ts`): `validateTheme(raw, errors,
  warnings)` and `resolveTextColor(color)` are reusable for another app's theme.
- **Calcite 5.2.1:**
  - `calcite-action-bar` has an `actions-end` slot.
  - `calcite-list` has `filterEnabled`/`filterProps` and a `filter-no-results` slot.
  - `calcite-list-item` has `content-start`, `content-end` and `actions-end` slots and a
    `calciteListItemSelect` event.
  - `calcite-flow` / `calcite-flow-item` give a stacked page with a back button.
  - The `apps` icon exists in `@esri/calcite-ui-icons`.
- Sketches are already saved per config name (`viewer:sketches:<name>`), so apps don't share
  sketches.

## Goals / Non-Goals

**Goals:**
- The Apps button and panel sit beside the existing panels, sharing `SidebarState`, Escape,
  insets and layout code. The component registry and `fill` stay unchanged.
- Nothing about the bar changes after first paint, including whether it exists.
- Other apps' configs are never fully validated, and their failures never affect the running
  app.

**Non-Goals:**
- Image thumbnails or screenshots for apps (`app.icon` is a Calcite glyph only).
- Switching apps without a page reload, or carrying the map extent, sketches or open panel
  into the next app.
- Offering apps on the config-error page shown when the current config is invalid.
- Metadata inside the catalog, tags or categories, or a "sign-in required" badge.
- Capping parallel listing fetches. That's needed only around 40 or more apps (see Risks).

## Decisions

### D1. The catalog is its own file, a list of names
- `apps/index.json` is `{ "apps": ["default", "county", ...] }` (paths and names per D12).
  - It's an object, so later catalog-level settings don't break the format.
  - It's not a viewer-config section, so the shared list isn't repeated in every config.
- `parseCatalog(raw)` returns the kept names in order, plus warnings. A name must match the
  `?app=` rule. A name that doesn't, or repeats one already kept, is dropped with one warning.
- Fetch outcomes:
  - **404:** no catalog, silently. That's a normal single-app deployment.
  - **Any other fetch failure, bad JSON, or no `apps` array:** no catalog, plus one
    `console.warn` naming the catalog URL and the reason.
- `?app=index` would load the catalog as a viewer config and fail validation. That's
  acceptable, and the docs mention it.
- **Alternatives:**
  - **The catalog holds each app's listing** (exploration option A). Rejected: every title is
    written twice and can drift from the config it opens.
  - **A build-time scan of `public/apps/`.** Rejected: an app added to a deployed build
    would need a rebuild.

### D2. The catalog is fetched alongside the config, and awaited before the sidebar
- `main.ts` starts `loadCatalog()` together with `loadConfig()`. It awaits the catalog just
  before building the sidebar.
- This keeps "nothing about the bar changes after first paint" true (sidebar spec), including
  the zero-panel case where the catalog decides whether the bar exists at all.
- Both requests are to small static files on the same origin. Running them in parallel, the
  added wait is at most the slower of the two.
- `load.ts` gains `loadNamedConfig(name, options)` and a shared fetch-and-parse helper.
  `loadConfig()` and the catalog and listing loaders all use it, so error texts stay alike
  ("Could not load … from <url>: HTTP 404.").
- **Alternative:** show the bar first and add the Apps button when the catalog arrives.
  Rejected: on a config with no panels, the whole bar, the map's padding and the title box
  would move.

### D3. When the Apps button shows
- The button shows when the catalog lists at least one name that isn't the current config
  name, and `config.app.selectorVisible !== false`.
- The current name comes from `configName(location.search)`, so no parameter and
  `?app=default` are the same app.
- When the current app isn't in the catalog, the button still shows and no row is marked
  current. This lets a hidden kiosk config offer the listed apps.

### D4. The sidebar takes an optional built-in end panel
- `createSidebar({ shell, slots, end? })`, where `end` is `{ id, heading, icon, element }`:
  - Its action goes in the action bar's `actions-end` slot, and its `calcite-panel` is
    appended like the others.
  - It's added to the same `actions` and `calcitePanels` maps, so the toggle, the close
    button, Escape, `aria` and `PANEL_OPEN`/`PANEL_CLOSE` notification work unchanged. Its
    element goes in the `components` map at once.
  - So the element gets the same `viewer-panel-open` and `viewer-panel-close` events as a
    panel component. The Apps panel listens for those, so `end` needs no callback of its own.
- The id is `":apps"`. A colon can't occur in a component id, so it can't collide.
- `fill` loops over `slots` only, so it never touches the end panel. The panel's content is
  the Apps flow from the start.
- `createSidebar` returns `undefined` only when there are no slots **and** no `end`.
- The panel's `calcite-panel` heading is "Apps". The flow inside it uses flow items with no
  heading of their own for the list page, so the heading isn't shown twice. The detail page
  shows the app's title.
- **Verified in task 3.3**, so the fallback wasn't needed:
  - Calcite's arrow-key navigation includes actions in `actions-end`.
  - The phone bar's right-to-left mirroring (sidebar D12) puts the `actions-end` group at the
    left end.

  The fallback would have appended the Apps action last in the default slot, with a
  `margin-block-start: auto` / `margin-inline-start: auto` spacer pushing it to the end.
- **Alternatives:**
  - **An `app-selector` component type.** Rejected in exploration: every config would have to
    repeat it, and the catalog isn't per-config.
  - **A separate action bar or a popover.** Rejected: it would duplicate the panel behavior
    the sidebar already has.

### D5. Listings: read once, after startup, leniently
- `AppDirectory` holds one entry per catalog name, each in state `loading`, `ready` or
  `unavailable`. Its `load()` runs once and is safe to call again.
- When `load()` is called:
  - At the end of `start()`, after `fill(panels)`, and on the `!map` early exit too, so the
    panel works when the map fails.
  - From the Apps panel's own `viewer-panel-open` listener (D4), the first time the panel
    opens.
- It fetches every listed name except the current one with `Promise.allSettled`. The current
  app's entry comes from the already-validated config.
- `readListing(raw)` checks only `raw.app`:
  - `title` must be a non-empty string, or the app is `unavailable`, with the reason
    "has no app.title".
  - `summary`, `description` and `icon` are kept only when they're valid. Otherwise they're
    treated as absent.
  - The theme goes through `validateTheme` with throwaway error lists. If it reports an error,
    the app gets the neutral tile.
- Each `unavailable` entry logs one `console.warn` with the URL and the reason.
- The list re-renders one row in place when its entry changes. Rows are keyed by name and
  never reordered.
- **Alternative:** fetch when the panel first opens, only. Rejected: the first open would
  always wait. Background loading after startup makes it instant in the usual case and costs
  nothing during startup.

### D6. Panel structure: `calcite-flow` with a list page and a detail page
- **List page:** a `calcite-flow-item` holding a `calcite-list` (`selection-mode="none"`,
  `label="Apps"`) with one `calcite-list-item` per entry:
  - `label`: the title. While loading or unavailable, the config name.
  - `description`: the summary, "Loading…", or "Unavailable".
  - `content-start` slot: the icon tile (D7). While loading, a neutral tile with a small
    `calcite-loader`.
  - `content-end` slot: a `calcite-chip` reading "Current", for the current app.
  - `actions-end` slot: a `calcite-action` with `icon="launch"`, `text="Open"`, `textEnabled`,
    and the label "Open <title>". Only for ready apps that aren't current.
- **Filter:** `filterEnabled` with `filterProps: ["label", "description"]` when the catalog has
  more than 6 names. The `filter-no-results` slot reads "No apps match".
- **Detail page:** `calciteListItemSelect` on a row pushes a second `calcite-flow-item` with
  `heading` set to the title and the flow's back button.
  - Calcite 5.2's `calcite-flow` displays every item marked `selected`, and treats the last one
    as the current page. Its back button only moves that mark back to the previous item and
    removes nothing.
  - So pushing the page sets `selected` on it and clears it on the list page.
  - On back, the page is removed on the next frame, and focus goes to the row it came from
    (`setFocus`).
- When the Apps panel closes, the detail item is removed and the list page is marked
  `selected` again, so reopening shows the list (spec).
- **Verified in task 4.2**, so the fallback wasn't needed: `calciteListItemSelect` fires on a row
  click with `selection-mode="none"`, and also on Enter, and not when the row's `actions-end`
  action is clicked. The fallback would have listened for `click` and Enter on the list item
  and ignored events from its actions.
- **Alternative:** a tile grid. Rejected in exploration: no room for the summary, and every tap
  would need the detail page.

### D7. Icon tile
- `createAppTile(listing, size)` makes a `span.app-tile` with a `calcite-icon`:
  - Its background is `--app-tile-color`, set from `theme.color`.
  - The glyph color is `theme.textColor ?? resolveTextColor(theme.color)`.
  - With no theme, `style.css` uses the panel's `--calcite-color-foreground-3` with
    `--calcite-color-text-2`.
- Sizes: 40 px with a 24 px glyph in rows, and 72 px with a 32 px glyph on the detail page. The
  corner radius is about 22% of the size, so the corners read as app icons and not as Calcite's
  small radius.
- Icon names aren't checked against Calcite's set, as panel icons aren't (sidebar D7). An
  unknown name shows an empty tile.
- No contrast warning for other apps' colors. The running app already warns about its own.

### D8. Detail page content
- **Order:** the 72 px tile and title as a header block, then the summary, then a full-width
  `calcite-button` "Open app" (`icon-start="launch"`), then an "About" section with the
  description, then a "Copy link" `calcite-button` (`appearance="outline"`,
  `icon-start="link"`).
- **Description:** split on blank lines (`/\n\s*\n/`). Each paragraph is a `<p>` set with
  `textContent`. Single line breaks are kept with `white-space: pre-line`. No HTML parsing
  anywhere.
- **Current app:** no Open button, and the note "You're using this app".
- **Unavailable app:** a `calcite-notice` (`kind="warning"`) with the title "This app can't be
  opened", and the reason and config URL as its message. There's no Open or Copy link button.
- **Copy link:**
  - Uses `navigator.clipboard.writeText(appUrl(name))`.
  - The button is left out when `navigator.clipboard?.writeText` is missing.
  - On success, the button's text reads "Link copied" with a check icon for 2 s.
  - On failure, it reads "Couldn't copy" for 2 s.
  - Using no alert avoids adding an alerts slot to the panel.

### D9. App URLs and opening
- `appUrl(name)` takes `new URL(import.meta.env.BASE_URL, location.href)`. It sets `?app=`
  to the name, or no query for `default`, and drops the hash.
- Opening calls `location.assign(appUrl(name))`. That's a full reload with a history entry. A
  reload is used because startup is single-shot: `fill` acts once, and `esriConfig` and the
  theme are global.
- Other query parameters are dropped. The viewer reads no parameter but `app`.

### D10. Config schema
- `AppSettings` in `types.ts` gains `summary?`, `description?`, `icon?` and
  `selectorVisible: boolean`, which defaults to `true`.
- `validate.ts` checks them like `titleVisible`, with errors by path (spec).
- `app` has no unknown-key warning today, and this change doesn't add one.
- The listing reader (D5) doesn't use `validateConfig`. Its looser rules are separate on
  purpose, so a broken map setting in another app doesn't hide that app.

### D11. Shipped sample
- `public/apps/index.json` lists `default` and one new sample app.
- The sample config is `field-notes.json`, with:
  - a title, summary, description, the `pencil` icon and a different theme color;
  - a reduced panel set: Search, Sketch and Layers;
  - the same sample layer.
- `default.json` (formerly `config/viewer.json`) gains a summary, a description and the
  `map` icon.
- Deployers replace both files. The docs say so, next to the existing sample-layer note.

### D12. Apps folder and names
- **Names:**
  - The URL parameter is `?app=<name>`, and the served folder is `apps/` (`public/apps/`,
    `dist/apps/`). "App" is the user-facing term everywhere: in the URL, the folder, the
    Apps panel and the docs. Each app's file is still a viewer config, and the docs say so.
  - The default app, loaded with no parameter, is `apps/default.json`. It says what it is,
    `?app=default` opens the same app, and startup stays a single config fetch.
  - The catalog is `apps/index.json`. It reads as the folder's listing and doesn't repeat the
    folder name.
- **Code:**
  - The source module folder `src/config/` keeps its name: it holds the config loader and
    validator, not apps.
  - In `load.ts`, `DEFAULT_CONFIG_NAME` becomes `"default"`, the parameter becomes `app`, the
    path becomes `apps/<name>.json`, and the parameter error names `app`.
  - The catalog path, `appUrl` and the Sketch panel's storage key all derive from these, so
    they follow without their own changes beyond the catalog file name.
- **Clean break:** there are no aliases.
  - `?config=` is ignored, without a warning, and the default app opens.
  - `config/*.json` is no longer read.
  - The project is pre-release, and an alias would keep two names for one thing in the docs.
- **Alternatives:**
  - **The first catalog app as the default.** Rejected: startup would have to wait for the
    catalog before fetching any config, and a single-app viewer would need a catalog.
  - **`home` or `main`.** Rejected: less clear that it's the app loaded with no parameter.
  - **Keep `?config=` as a deprecated alias.** Rejected for a pre-release project.
  - **`apps/apps.json` or `apps/catalog.json`.** Rejected: the first repeats the folder name.
    With the second, `?app=catalog` would load the catalog as a config.

## Risks / Trade-offs

- **[Catalog request delays the sidebar]** A slow `apps/index.json` delays the sidebar and map. →
  It runs in parallel with the config fetch on the same origin, so the delay is the same kind
  of risk the config already carries. A hung request is not given a timeout here. If that
  proves to be a problem, add a short timeout that treats a late catalog as absent.
- **[Many apps]** With N apps, N−1 config fetches run at once after startup. → Fine for tens
  of apps, since configs are a few KB each and later visits revalidate to 304s. Around 40 or
  more, cap the number of parallel fetches or fill rows as they scroll into view (Non-Goal).
- **[Stale listing]** A listing reflects the config as fetched on this page load. → Each page
  load fetches again with `no-cache`.
- **[Calcite slot and event behavior]** D4 and D6 relied on Calcite 5.2 behavior that wasn't
  documented. → Both were checked in tasks 3.3 and 4.2 and held, so their fallbacks weren't
  used. The `calcite-flow` selection quirk found while building (D6) is handled in
  `AppsPanel.ts`. A Calcite upgrade should re-check the Apps panel's detail page and Back
  button.
- **[Breaking rename]** Old `?config=` links open the default app, and deployments must move
  `config/*.json` to `apps/` and rename `viewer.json` to `default.json`. Sketches saved in
  the default app under `viewer:sketches:viewer` no longer show. → Pre-release, so accepted
  (D12). The docs say what to move.
- **[Every listed config is public]** The panel fetches each listed config. → Configs are
  already served to anyone, and credentials are banned from them (viewer-config). Nothing new
  is exposed.

## Migration Plan

- Deploy as usual, after moving `config/*.json` to `apps/` and renaming `viewer.json` to
  `default.json` (D12). Deployments without `apps/index.json` otherwise behave as before,
  apart from one 404 request at startup.
- Manual checks run on the dev server with temporary local configs that aren't committed:
  - a catalog with 8 entries, for the filter;
  - an entry whose file is missing;
  - a config with no panel components;
  - a config with an invalid `map.zoom`;
  - a slow-layer config, from show-sidebar-at-startup, for the early-open and map-failure cases.
- Rollback: revert the change, or delete `apps/index.json` from a deployment to hide the
  selector without a rebuild.
