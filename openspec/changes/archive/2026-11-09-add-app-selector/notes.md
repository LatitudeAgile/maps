# Notes

Manual checks ran on the dev server (`vite --port 5199`) with Playwright scripts kept outside the
repo, against Chromium 158. Temporary configs were served by request routing in those scripts, not
written to `public/config/`.

## 1. Catalog loading

- **1.1** The shipped config loads as before. `?config=nothere` shows "Could not load the config
  from …/config/nothere.json: HTTP 404 Not Found."
  - Found while checking: the Vite dev server answered a missing `config/*.json` with
    `index.html` (its HTML fallback for `Accept: */*`), so a missing config read as "not valid
    JSON" in dev only. `fetchJson` now sends `Accept: application/json`, which skips that
    fallback; static hosts are unaffected. This also makes the existing viewer-config scenario
    "Named config missing" hold on the dev server.
- **1.2–1.3** `apps.json` is requested alongside `viewer.json`. Checks:
  - "No catalog" (404): no catalog log at all.
  - "Malformed catalog": one warning, "The app catalog at …/config/apps.json is not valid JSON: …
    No apps are offered."
  - "Invalid and repeated names": one warning for `apps[1]` (`../secrets`), one for the repeat
    at `apps[3]`. Parsed result `["viewer", "parks"]`, checked by importing `parseCatalog` in the
    page. No request for `secrets`.
- **1.4** The documented example `{ "apps": ["viewer", "county", "parks"] }` loads with no
  catalog warning.

## 2. Listing settings

- **2.1** "Invalid summary": no map, "app.summary: Expected a non-empty string." "Wrong type"
  (`selectorVisible: "no"`): no map, "app.selectorVisible: Expected true or false." "Valid listing
  settings": the map starts.
- **2.2** Documented in the Settings table and the Apps section. Names and defaults match
  `validate.ts`; the `map` icon default is applied by the panel.

## 3. Apps button

- **3.1** The end panel's element sits in the sidebar's components map, so it gets the same
  `viewer-panel-open`/`viewer-panel-close` events as panel components. It uses those instead of
  the `onOpen` callback design D4 sketched.
- **3.2** At 1280×800 the Apps button is in `actions-end`, after Print, at the bottom of the bar.
  - "Only the current app listed": no button.
  - "Current app not in the catalog" (`?config=kiosk`): the button shows.
  - "Button hidden": no button.
  - "Only the Apps button": a bar holding Apps alone. The title box is at x=66, beside the bar,
    at first paint and after loading. It's a full-height bar with one icon at the bottom, as the
    existing full-height requirement says.
  - "No panel components" with no catalog: no sidebar.
- **3.3** D4's unverified points both held, so no fallback was needed:
  - 375×667: Apps at x=8 (left end), Search rightmost at x=335.
  - Arrow keys include the `actions-end` icon in both layouts. Wide: Down walks Search … Print,
    Apps, then wraps. Phone: Left walks leftward to Apps, Right walks rightward. Tab leaves the
    bar.
- **3.4** At 1280×800 and 375×667:
  - "Open and switch": Apps opens; Legend replaces it.
  - "Escape": the sidebar collapses, and focus is on Apps.
  - The close button does the same.
  - Enter on the focused Apps button opens it.
  - The accessibility tree shows `button "Apps"`, and `aria.expanded` follows the panel.
  - The themed bar is solid with Apps open and 0.85 when collapsed.
  - Map padding and `--sidebar-inset-start` follow the Apps panel: left 469 wide; bottom 126 on
    the phone.
- Docs: the Sidebar section of `docs/configuration.md` now covers the Apps button and the
  apps-only bar.

## 4. Apps list

- **4.2**
  - "Rows": the current app has a "Current" chip and no Open action. Parks shows its title,
    its summary and "Open Parks & Trails".
  - "No summary": the row shows the title alone.
  - "Themed tile": parks `#2e7d32` with a white `tree` glyph.
  - "Default tile": `map` glyph on `foreground-3`.
  - D6's unverified point held, so no fallback was needed: a row click fires
    `calciteListItemSelect`, and the Open action navigates without firing it.
  - Rows carry `data-app="<name>"`, since `value` isn't reflected as an attribute.
- **4.3** Run with a layer whose requests are held for 10 s:
  - "No requests during startup": with the panel never opened, the components were ready at
    about 11.9 s, and `parks.json`/`plain.json` were requested then.
  - "Opened early": opened at 2.8 s, the listings were requested at 2.8 s. Parks, delayed 2 s,
    showed "parks / Loading…" with a loader tile, then filled in place.
  - After opening and closing the panel three times, then the end of startup, each config was
    requested exactly once.
- **4.4**
  - "Config missing" (`roads` 404): the row reads "roads / Unavailable" with a warning tile and
    no Open action. The console warning gives the URL and "HTTP 404 Not Found".
  - Missing `app.title`: unavailable, with the warning "Its config has no app.title: <url>."
  - "Other settings invalid" (`map.zoom: "five"`): listed with its title, summary and Open.
    Opening it shows its own validation error.
  - "Invalid listing value" (`summary: 12`): title alone.
  - "Open from a row": `?config=parks`, titled "Parks & Trails".
  - "Back to the previous app": the bare URL, back on the default app.
  - "Map fails": Chromium launched with `--disable-webgl --disable-3d-apis`. The SDK shows
    "Unable to display map. WebGL2 support is required." The Apps panel still lists the apps,
    and Open loads `?config=parks`.
    - Blocking the map component's module wasn't possible: Vite pre-bundles it, so the URL
      pattern doesn't match.

## 5. Detail page, Copy link and filter

- **5.1** Found while checking: Calcite 5.2's `calcite-flow` displays *every* flow item marked
  `selected`, and treats the last one as the current page. Its back button only moves that
  mark. So:
  - Pushing the detail page unmarks the list page and marks the new page.
  - After Back (on the next frame), the page is removed, and focus goes to the row it came from.
  - Closing the panel removes the page and marks the list again.
- **5.1** Checks:
  - "Detail page" (parks): it shows the tile, the title, the summary, "Open app", and the About
    section as two paragraphs.
  - "Markup shown as text": the paragraph text is `<b>Bold</b>`, with no `<b>` element.
  - "Back": the list is shown again, with focus on the parks row.
  - Keyboard: ArrowUp to the roads row, then Enter, opens its page.
  - "Unavailable details" (roads 404): the notice says "This app can't be opened. Could not load
    the config from …/config/roads.json: HTTP 404 Not Found." There's no Open button.
  - "Current app details": "You're using this app." and no Open button.
  - Closing the panel on a detail page and reopening it shows the list.
  - "Open app" loads `?config=parks`.
- **5.2** "Copy link":
  - The button reads "Link copied" and resets to "Copy link" after 2 s.
  - The clipboard holds `http://localhost:5199/?config=parks`, and opening that URL shows Parks
    & Trails.
  - With `navigator.clipboard` removed, the page shows only "Open app".
  - Every readable app, the current one included, gets the button, as the spec says.
- **5.3**
  - "Filter" (8 apps): typing "trail" leaves Parks & Trails, matched on its title, and App a7,
    matched on its summary "Hiking trail maps". "zzzz" shows "No apps match".
  - "Few apps" (3): no filter box.

## 6. Sample apps and integration

- **6.1** The shipped `viewer` and `field-notes` apps load with no config or catalog warnings.
  Each lists the other with an Open action and marks itself Current. Field Notes has a purple
  `#7b3fa0` tile with the `pencil` glyph. The viewer's summary wraps to two lines in the row.
- **6.2** The README's Configure section names the sample `apps.json` and `field-notes.json` and
  links to `docs/configuration.md#apps`, which resolves.
- **6.3** Run with the shipped configs, keyed (port 5199, `.env.local`) and keyless (port 5200,
  `VITE_ARCGIS_API_KEY=` empty), at 1280×800 and 375×667:
  - The bar shows every panel, then Apps. Keyless leaves out Directions, as before.
  - Phone: Search rightmost (x=335) and Apps at x=8.
  - Themed bar: 0.85 when collapsed and solid with a panel open.
  - Search opens, Apps switches, and the Apps icon toggles the panel closed.
  - Keyboard: from Search (focused with `setFocus()`), Up on wide screens and Right on phones
    wraps to Apps, and Enter opens it. Escape collapses the panel, with focus on the icon. Tab
    leaves the bar.
    - A first run used Playwright's `.focus()`, which doesn't move Calcite's roving index, so the
      arrow counted from the last clicked icon. That was a test artifact.
  - Opening Field Notes loads `?config=field-notes`, titled "Field Notes", with Search, Sketch,
    Layers and Apps. Back returns to the bare URL.
  - Sketches: a point drawn in the default app is stored under `viewer:sketches:viewer`.
    Field Notes has 0 sketch graphics, and back in the default app the point is still there.
  - Console: keyless, no errors. Keyed, several HTTP 401s, which come from the local key not
    having the basemap styles privilege. The viewer already warns about that, and it isn't
    related to this change.
- **Build** `npm run build` succeeds. `dist/config/` holds `apps.json`, `field-notes.json` and
  `viewer.json`.
- **Docs follow-up from 1.1:** `vite preview` answered a missing config with `index.html` for
  `Accept: */*` and with 404 for `Accept: application/json`. So the guide's note that
  "`vite preview` answers missing files with index.html" no longer holds and was rewritten. It
  now says hosts that do this make a missing `apps.json` log a warning.

## 7. Rename to apps (design D12)

- **7.1** `load.ts`:
  - `DEFAULT_CONFIG_NAME` is `"default"`, with new `APPS_FOLDER` (`apps`) and `APP_PARAM`
    (`app`). Configs resolve as `apps/<name>.json`.
  - The parameter error reads: "The "app" URL parameter must be an app name … such as
    ?app=county."

  The catalog path is `apps/index.json`, built from `APPS_FOLDER`. `appUrl` writes `?app=`. The
  Sketch panel's key follows `configName`, so the default app's sketches are under
  `viewer:sketches:default`. `npm run check` passes, and a grep of `src/` finds no old form
  outside imports from `src/config/`.
- **7.2** The files were moved:
  - `public/config/viewer.json` → `public/apps/default.json`, with `git mv`;
  - `apps.json` → `index.json`, listing `default` and `field-notes`;
  - `field-notes.json` moved as it was.

  The samples' "replace this" text points at the new paths. On the dev server:
  - "Default config file is used": no parameter requests `apps/index.json` and
    `apps/default.json`.
  - "Default app by name": `?app=default` gives the same requests and map.
  - "Named config": `?app=field-notes` is titled "Field Notes".
  - "Named config missing": `?app=nothere` shows "Could not load the config from
    …/apps/nothere.json: HTTP 404 Not Found."
  - "Path or URL rejected": `?app=../secrets` and `?app=https://…` show the `app` parameter
    error. Only `apps/index.json` is requested.
  - "Old parameter ignored": `?config=county` requests `apps/default.json` and opens the
    default app. Neither `config/county.json` nor `apps/county.json` is requested.
- **7.3** Docs updated to `?app=`, `apps/`, `apps/default.json` and `apps/index.json`:
  - `docs/configuration.md`:
    - its intro and "Choosing an app by URL";
    - a new "Moving from `config/`" note;
    - the Apps section, including the `?app=index` caveat;
    - the shipped-default example, now with the listing keys;
    - the sketch storage text.
  - `README.md`;
  - `docs/custom-components.md`.

  A grep finds `?config=` and `config/viewer.json` only in the migration note.
- **7.4** Run with the shipped apps:
  - "Rows": `default` is "ArcGIS Sidebar Viewer" and Current; Field Notes has Open.
  - "Copy link": the clipboard holds `http://localhost:5199/?app=field-notes`.
  - Sketches: a point drawn in the default app is stored under `viewer:sketches:default`.
  - "Open from a row": `?app=field-notes`, "Field Notes", with 0 sketch graphics.
  - "Back to the previous app": the bare URL, back in the default app, where the point is
    still there.
  - `npm run build`, from a clean `dist/` (git-ignored): `dist/apps/` holds `default.json`,
    `field-notes.json` and `index.json`, and there is no `dist/config/`.
- Housekeeping: the dev server started for 7.2 exited because port 5199 was still held by the
  earlier run's server. Stopping the `npx` wrapper hadn't stopped its child. That server serves
  the same working tree, so the checks are valid.
