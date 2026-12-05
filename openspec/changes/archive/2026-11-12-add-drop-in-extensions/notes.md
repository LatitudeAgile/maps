# Notes

Browser checks were run on the dev server (`npm run dev`) with a throwaway Playwright script
(headed Chromium, 1280x800 unless stated). Screenshots were looked at, not only the script's
output.

## 1. The viewer API

- **1.1:** `"viewer"` resolves with `paths` and no `baseUrl` under TypeScript 6, so the
  fallback wasn't needed.
  - A probe in `extensions/` importing an export that exists passed `npm run check`, and one
    importing a missing export failed with TS2305.
  - The dev server rewrote the import to `/src/components/api.ts`.
- **1.3, saved data kept:** on the code from before the switch, a point sketch was drawn in
  `?app=default` and a "Key check" bookmark was added in `?app=survey-tools`. That stored
  `viewer:sketches:default` and `viewer:bookmarks:survey-tools`. After the switch, with the
  same browser profile:
  - `default` still shows the sketch, and `field-notes` shows no sketches.
  - `survey-tools` lists "Key check" after its configured bookmarks, and `redlands-parks`
    shows only its own.
  - The storage keys are unchanged. (The task says the bookmark goes in `default`, but
    `default` has no bookmarks component, so `survey-tools` was used, with `redlands-parks`
    as the other app.)
- **1.3, stop on close:**
  - Sketch: with a polyline started, closing the panel left no active tool.
  - Measure (`survey-tools`, panel): with a distance measurement in progress, closing the
    panel took it from `measuring` to `ready`.
- No console errors in any of these runs. Calcite's own deprecation warnings
  (`collapsible`) were there before this change.

## 2. Manifests and discovery

- **2.1:** the manifest types moved from `registry.ts` to `src/components/componentType.ts`,
  which has no runtime imports, so `"viewer"` can export `defineComponentType` without
  importing the registry. `registry.ts` re-exports the types for existing importers.
  `OptionKind` is derived from `NAMED_OPTION_KINDS`, which `extensions.ts` also checks
  against.
- **1.4 doc samples:** the 15 `ts` blocks in `viewer-api.md` and the three guides were pasted
  into a scratch extension and typechecked. The only errors were from taking excerpts out of
  context: unused locals under `noUnusedLocals`, an import-only snippet, and a missing
  `./index.ts`. None came from API usage.
- **2.2:** adding a scratch name to `builtInTypes.json` logged the mismatch error in dev, and
  removing it cleared the error.
- **2.3, dev reload:** with `?app=scratch-probe` open (an entry of type `probe-one`, so the
  page showed the config error), adding `extensions/probe-one/` reloaded the page once and the
  component showed. Removing it reloaded the page and the config error came back. Removal
  causes two loads: the plugin's reload, plus Vite's own reload for a deleted module that was
  in use. Changes within 150 ms are collapsed into one plugin reload. `npm run build` passes;
  the `INEFFECTIVE_DYNAMIC_IMPORT` warning for `WebMap.js` was already there.
- **2.4:** scratch folders, all present at once:
  - `legend` (valid manifest): skipped, "legend is a built-in type". An app with `legend`
    showed the built-in Legend panel.
  - `trail-report` with no `tag`: skipped, "its manifest has no tag". Shown in the config
    error notice at its entry's `type`.
  - `wrong-case` with `Component.ts`: skipped, "it has no component.ts (it has Component.ts;
    the name must be all lowercase)". Its app didn't use it and worked.
  - `trails-a` and `trails-b`, both with `viewer-trails`: `trails-a` was available (its panel
    showed), and `trails-b` was skipped, "its tag viewer-trails is already used by
    trails-a".
  - `api-future` (`apiVersion: 99`): "it was written for viewer API 99, and this viewer
    supports version 1".
  - `api-none`: "its manifest has no apiVersion".
  - `.drafts` (no manifest): no message, not a type.
  - `my-widget` (no folder): "Expected one of: ...", listing `hello-world` and `trails-a`.

  Each skipped folder was logged once with `console.warn` on start, without `debug`. A valid
  `trail-report` showed its panel (heading, `code` icon) and its corner copy. After deleting
  the folder, the entry failed with the type list, which no longer had `trail-report`.
- **2.5:** built with a scratch `trail-report` and checked with `vite preview`. Its element is
  in its own chunk (`trail-report-*.js`). `?app=default` didn't request that chunk, and an app
  using the type did.

## 3. Corner look from `cornerStyle`

- **3.1, built-ins unchanged:** before the change, the computed `box-shadow`, width,
  `min-width`, `min-height` and `overflow-y` of every corner element were recorded for
  `default`, `survey-tools`, `city-scene`, `half-dome`, `web-map` and `redlands-parks`, at
  1280x800 and 375x667, with each expand opened in turn (28 readings). After the change, all
  28 matched.
  - The first try gave SDK panels in an expand (Print, Bookmarks, Legend) a `min-width` of
    300 px. Their rendered size was the same, but on a screen under 300 px wide it could
    overflow. So inside an expand, the stage now gives the panel class only to non-SDK
    elements, since the SDK sizes its own there. This is a narrower rule than the design's
    `:not(...)` fallback, and does the same job.
  - Screenshots matched pixel for pixel, except for map labels and tiles that render
    differently between loads (`survey-tools` at 1280, away from any corner component) and
    5 px of 3D noise in `city-scene`.
- **3.2:**
  - A scratch panel-style extension placed top-right above a Legend had the same shadow and a
    300 px width.
  - At first it was 316 px wide, because of its own 8 px padding, so panel-style items now use
    `box-sizing: border-box`.
  - With tall content (1672 px) it at first ran off the map and pushed the Legend below the
    map too, because neither the SDK's slotted rules nor ours cap height. The corner stack is
    now capped at the viewport height less the gutters, and panel-style items shrink to share
    it and scroll. The scratch component was then 726 px tall and scrolled. The Legend shrank
    from 57 to 32 px and stayed visible, and could scroll. This only applies when a corner's
    content is taller than the map: the 28 built-in readings were unchanged with the cap.
  - A button-style extension below Home had Home's shadow.
  - An extension without `cornerStyle` had no shadow and kept its own width.
- **3.3:** the screenshots in `docs/components/images/` were taken from scratch extensions
  styled only with Calcite tokens. Every token named in the guide was read from the running
  app: all exist, and color tokens are `light-dark(...)` expressions, so the guide shows how
  to read a resolved color.

## 4. `hello-world` moves to `extensions/`

- **4.1:** moved with `git mv`, so history follows. All 18 checks passed in one browser run,
  with no console errors:
  - **Corner and panel:** a corner copy with `greeting: "Hi from the team"` (heading shown),
    and a panel copy with the default "Hello, world". Both showed the center; the panel's
    icon and heading were `code` and "Hello"; the corner copy has the panel look.
  - **Sidebar events:** told open, close, open, close for: open Hello, switch to Legend, open
    Hello, Escape. Asking to open with Legend open opened Hello only, with its icon active.
    The corner copy's request opened nothing, and it was never told.
  - **Expand:** the button has the `code` icon, the "Hello" tooltip and the button look, and
    opens to show the center. It was told open, close, open, close for: open, Escape, open,
    button. Asking to open opened it. `expand: { "expanded": true }` was told open once, at
    startup.
  - **Follows the map:** after going to -104.99, 39.74 it showed "-104.99, 39.74". After the
    element was removed and the map moved, its text didn't change.
  - **Validation:** `"greeting": 5` failed with
    `components[0].options.greeting: Expected a string.`
  - **Scene:** in a 3D scene, the corner and panel copies both showed "-106.50, 40.20" after
    going there.
  - **Imports:** `extensions/hello-world/` imports only `"viewer"`, `@arcgis/`, `@esri/` and
    its own files.

  `hello-world` in a corner now has the panel look (shadow, 300 px). Before, it had none: that
  was intended by the design (D5).
- **4.2:** `extensions/hello-world/` was copied to `extensions/trail-report/`, changing only
  the copy (file and class name, tag, heading, default). An app with
  `{ "id": "trails", "type": "trail-report" }` showed its icon, and the panel opened with the
  heading "Trail report" and a `viewer-trail-report` element. No console errors. Copy deleted.
- **4.3:** a grep for `custom-components.md`, `docs/extensions.md`, `(extensions.md)`,
  `components/custom` and `custom/hello-world` outside `openspec/changes/` finds only the
  intentional "Moving from `src/components/custom/`" section in `sharing.md`, and the main
  `custom-components` spec, whose scenarios this change's delta replaces at archive. The
  layer-hook error message in `src/config/layers.ts` now points at `docs/layer-hooks.md`.

## 5. The scaffolder

All runs used piped answers (the script reads stdin line by line, so it works the same from a
terminal or a pipe). Generated folders and scratch apps were deleted, and `survey-tools.json`
was restored with `git checkout`.

- **5.1:** an `all-on` folder with every block kept and one option of each of the 15 kinds
  passed `npm run check`. An `all-off` folder (panel only, 2D, no features) has no container
  listeners, storage code, `configure` hook or `describe` helper.
- **5.2:**
  - **Defaults throughout:** `trail-report` plus Enter at every question gave the heading
    "Trail report", `code`, no `placements` (all allowed), `cornerStyle: "panel"`,
    `expandable: true`, no `views` (both), no options and no app change.
  - **Name checks:** `TrailReport` suggested `trail-report`; `legend` was refused as a
    built-in; an existing `trail-report` folder was refused. Each was asked again.
  - **Icon:** `not-an-icon` was refused and asked again; `pin` was accepted.
  - **Panel only:** choosing it skipped the corner look and expand questions, and gave
    `placements: ["panel"]`.
  - **Options:** `minLength`, `number`, `5` gave the option and default. In the browser,
    `"minLength": "long"` failed with `components[0].options.minLength: Expected a number.`
  - **Next steps:** printed every time.
  - **Cancel:** closing stdin at the options question exited with 130, printing "Cancelled.
    Nothing was written." No folder or temporary folder was left. Ctrl+C in a terminal runs
    the same handler (readline's `SIGINT`), but couldn't be sent to a child process on this
    Windows machine, so stdin closing stood in for it.
- **5.3:**
  - `--name trail-report --views 2d --option minLength:number=5 --yes` asked nothing and gave
    a 2D-only type with the option and its default.
  - `--views 4d` failed with `--views accepts 2d, 3d or both, not "4d".` and wrote nothing.
  - `--yes` without `--name` failed with `--yes needs --name, ...`. An unknown flag and a bad
    default (`a:oneOf(b|c)=d`) failed with clear messages.
  - `--help` lists every flag with its values and default.
- **5.4:**
  - Adding to `survey-tools`: `git diff` showed the last entry gaining a comma, plus one added
    line with the same indentation. Nothing else changed, and `?app=survey-tools` showed the
    Trail report panel.
  - A second run for the same app gave the id `trail-report-2`.
  - Scratch apps with CRLF line endings, an empty `components: []`, and no `components` key
    all got the entry, and the CRLF file kept CRLF throughout.
  - "No app" changed nothing and printed the entry.
- **5.5:** the generated components, in the browser:
  - `trail-report` (defaults) in a panel showed the heading and the map's scale. Behind an
    expand, its button had the `code` icon and opened it.
  - `all-on` (every feature, a `number` option with a default and a `oneOf` option): the Panel
    row went Open, then Closed, with its panel. `minLength` 5 and `unit` "kilometers" reached
    the element. A note typed in `scratch-gen` was still there after a reload, stored under
    `viewer:all-on:scratch-gen`, and was empty in `scratch-gen2`.
  - `all-off` showed only the scale row and no note input.
  - The README lists the type, its options with kinds and defaults, and config entries. A `|`
    inside a kind in the options table is now escaped, so the Markdown table doesn't break.

  No console errors.
- **5.6:** in PowerShell, with the answers piped in, the same questions were asked in the
  same order. The files had no CR bytes, and were byte-identical to a Git Bash run with the
  same answers. PowerShell starts piped input with a byte order mark. `trim()` already
  removed it from the name, but it was echoed, so the script now strips it from each line.
- **5.7:** following `getting-started.md` word for word:
  - The interactive run in the guide and its `--yes` one-liner gave identical files.
  - In `default.json`: the walking icon; the panel showed scale, `minLength` 5 and "Panel:
    Open", then "Closed" when closed. `minLength: 8` showed 8. `"long"` gave the guide's
    error text, `components[10].options.minLength` (the guide first said 9 and was fixed).
  - Top-right: a shadow and 300 px wide.
  - Expand: the walking icon, open said "Open", and Escape closed it. At 375 px it opened as
    a sheet.
  - Added to `city-scene`, it found the scene.
  - The hand copy (`my-component`, changed only inside the folder) showed "My component" in
    a panel. Behind an expand, its listeners logged "opened" then "closed".

  `default.json` and `city-scene.json` were restored.

## 6. Integration checks

- **6.1:** all seven apps in `public/apps/index.json` were opened with the key (dev server on
  5173, key from `.env.local`) and without it (a second dev server on 5174, with
  `VITE_ARCGIS_API_KEY` set to empty, which overrides `.env.local`). Each was checked at
  1280x800 and 375x667.
  - Every app's map was ready, and every sidebar panel opened with content.
  - The corner components were the same in both runs.
  - No console errors. The only warnings were Calcite's own deprecation notices, and, without
    the key, the existing "components "directions" is left out ..." warning in `default` and
    `web-map`.
  - Built-in corner looks were checked against the pre-change state in group 3.
- **6.2:** `npm run build` put `hello-world` in its own chunk (`hello-world-*.js`, 1.8 kB). In
  `vite preview`, an app with a panel `hello-world` (greeting "From the build") and a corner
  one behind an expand showed the greeting, opened the expand, and showed the center. No
  console errors.
- **6.3:** `openspec validate add-drop-in-extensions --strict` passes.
