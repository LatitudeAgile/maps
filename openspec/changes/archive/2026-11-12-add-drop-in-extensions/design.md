# Design

## Context

- **Registry** ([src/components/registry.ts](../../../src/components/registry.ts)):
  - `COMPONENT_TYPES` is one object literal holding every type, `hello-world` included.
  - `ComponentType` extends `ComponentTypeSchema` (options, defaults, placements, views,
    expandable) with `tag`, `load`, `panel`, `expandMode`, `configure`, `keyless`, and two
    flags for SDK quirks of built-in types: `reportsLocationErrors` and `locationMarker`.
  - `createComponents.ts`, `keyless.ts`, `viewLimits.ts` and `config/validate.ts` all read
    `COMPONENT_TYPES` and also accept a `types` override.
- **Validation** ([src/config/validate.ts](../../../src/config/validate.ts)): an unknown
  `type` fails with an error that lists the registered types. `main.ts` shows errors in the
  config error notice, and logs warnings with `console.warn`.
- **Errors at runtime:** the stage reports load and setup failures on `app.errors`, which
  is logged only when `debug` is on.
- **Viewer internals used by components:**
  - `findViewElement` and `ViewElement` from `src/map/viewElement.ts`.
  - `PANEL_OPEN`, `PANEL_CLOSE`, `PANEL_REQUEST_OPEN` and `requestPanelOpen` from
    `src/sidebar/panelEvents.ts`.
  - `configName` and `DEFAULT_CONFIG_NAME` from `src/config/load.ts`, used by Sketch and
    Bookmarks for their storage keys: `viewer:sketches:<app>` and `viewer:bookmarks:<app>`.
- **Corner styling** ([src/style.css](../../../src/style.css)): two `:is(...)` tag lists.
  - The first gives a shadow to the SDK's buttons and panels plus `viewer-measure`.
  - The second gives panel width, minimum size and scrolling to `arcgis-legend`,
    `arcgis-layer-list`, `arcgis-basemap-gallery`, `arcgis-directions`, `arcgis-print`,
    `arcgis-bookmarks` and `viewer-measure`.
  - A third rule gives `viewer-measure` a minimum width inside an expand.
- **App configs** (`public/apps/*.json`): formatted by hand. Short objects and arrays are on
  one line, so rewriting a file with `JSON.stringify` would reformat all of it.
  `public/apps/index.json` is the catalog, not an app.
- **Repo:** `.gitattributes` sets `eol=lf`. The engine requirement is Node >= 20; Node 24 is in
  use. `@esri/calcite-ui-icons` (4.6.0) is installed as a dependency of Calcite, and its
  `docs/icons.json` holds the icon names as keys.
- **Name overlap:** `src/extensions/hooks.ts` holds layer hooks. This change doesn't move it
  (see Non-Goals).

## Goals / Non-Goals

**Goals:**
- An extension folder has one manifest and only folder-local imports plus `"viewer"`. Built-in
  code never names an extension.
- Every problem with a folder is found at startup and explained, without stopping the viewer.
- The built-in types and the extensions share the same manifest fields and corner styling.
- The scaffolder needs no dependencies, works the same on every OS, and writes all of its
  files or none of them.

**Non-Goals:**
- Loading prebuilt components at runtime, from `dist/` or a URL.
- Moving layer hooks into `extensions/`. Hooks keep their registry in
  `src/extensions/hooks.ts`. A later change can give them drop-in folders too, and this
  change's discovery is built so it can grow to cover them.
- Packaging extensions for npm, or any version beyond `apiVersion`.
- Enforcing the import rule with a linter. It is documented, and `hello-world` follows it.
- Opening the built-ins' SDK flags (`reportsLocationErrors`, `locationMarker`) to extensions.

## Decisions

### D1. Discovery through a small Vite plugin with a virtual module

A plugin in `vite/extensionsPlugin.ts`, registered in `vite.config.ts`, serves the virtual
module `virtual:viewer-extensions`.

- When the module loads, the plugin reads `extensions/` with `fs.readdirSync` and returns one
  record per folder:
  - With a manifest: `{ folder, manifest }`, where `manifest` is the default import of
    `/extensions/<folder>/component.ts`.
  - Otherwise: `{ folder, problem }`. Problems are "no `component.ts`", or a near-miss such as
    "found `Component.ts`; the manifest must be named `component.ts`".
- Folder names are listed exactly as stored on disk, so a wrong-case file name is caught on
  Windows too.
- Folders whose names start with a dot are ignored, with no record and no message. That covers
  the scaffolder's temporary `.new-<name>-<random>/` folder (D7), which would otherwise show up
  as a broken extension while the dev server is running, and also stray tool folders such as
  `.vscode` or `.git`.
- In dev, the plugin watches `extensions/`. When a folder or a `component.ts` is added or
  removed, it invalidates the virtual module and sends a full reload. Edits to an existing
  extension use normal HMR.
- `src/vite-env.d.ts` declares the module's type for `tsc`.

**Alternatives:**
- `import.meta.glob("/extensions/*/component.ts", { eager: true })` alone. It is simpler, but it
  can't see a folder that has no manifest, so the most common mistake would fail silently.
- A lazy glob over `extensions/*/*`. It would also see non-code files such as README.md, which
  Vite can't import.
- The central registry, as today. It is what this change replaces.

### D2. The manifest is a typed object returned by `defineComponentType`

`component.ts` default-exports `defineComponentType({...})`, an identity function exported by
`"viewer"` that exists to give the object its type.

- **Fields:** `apiVersion` (required), `tag`, `load`, `panel: { heading, icon }`, `options`,
  `defaults`, `placements`, `views`, `expandable`, `expandMode`, `cornerStyle`, `configure`
  and `keyless`.
- **Types:** the type is `ExtensionManifest`. `ComponentType` becomes
  `ExtensionManifest & { reportsLocationErrors?, locationMarker? }` without `apiVersion`.
  Built-in entries don't change shape, apart from `cornerStyle`.
- **Laziness:** the manifest is imported at startup, so it must not import the element
  statically. `load: () => import("./index.ts")` keeps the element out of the main bundle. The
  docs and the template say so, and the scaffolder always writes it that way.
- **No import cycle:** `"viewer"` must not import `registry.ts` at runtime. It re-exports
  small modules and types only, so the chain registry → virtual module → manifest → `"viewer"`
  has no cycle.

**Alternatives:**
- A JSON manifest. It can't hold `load`, `configure` or `keyless`.
- Putting the type name in the manifest. Then the folder name and the type name could
  disagree.

### D3. Manifests are checked at startup; problems skip the folder

`src/components/extensions.ts` turns the virtual module's records into
`{ types: Record<string, ComponentType>, skipped: Map<string, string> }`. Folders are handled in
alphabetical order, and the first folder to claim a tag keeps it. A folder is skipped, with its
reason, when:

- it has no `component.ts`, or `component.ts` has no default export;
- its name doesn't match `^[a-z][a-z0-9]*(-[a-z0-9]+)*$`;
- its name is a built-in type;
- `apiVersion` is missing or not `API_VERSION`;
- `tag` is not a valid custom element name, starts with `arcgis-` or `calcite-`, or is
  already used by a built-in or an earlier folder;
- `load` is not a function, or `panel.heading` or `panel.icon` is not a non-empty string;
- an option kind, a placement, a view, `expandMode` or `cornerStyle` is not one the viewer
  knows.

Option kinds are checked against the same list `OptionKind` describes, from one exported
constant, so the check and the type can't drift.

The registry exports `COMPONENT_TYPES` (built-ins merged with the extension types, built-ins
first) and `SKIPPED_EXTENSIONS`.

- `main.ts` logs one `console.warn` per skipped folder on every start, not only with `debug`,
  as it does for config warnings.
- `validate.ts` takes the skipped map through its context. For an entry whose `type` is a
  skipped folder, the error says `extensions/<type>/ was skipped: <reason>`, instead of the
  list of types.

**Alternative:** throwing on a bad folder. That would break every app over one folder it might
not even use.

### D4. `"viewer"` is an alias for `src/components/api.ts`

- **Vite:** `resolve.alias` with `{ find: /^viewer$/, replacement: <abs path to api.ts> }`. The
  pattern matches only the exact specifier, so a package named `viewer-something` isn't caught.
- **TypeScript:** `tsconfig.json` gets `"paths": { "viewer": ["./src/components/api.ts"] }`,
  and `"extensions"` is added to `include`. That `paths` works without `baseUrl` under
  TypeScript 6 with `moduleResolution: "Bundler"` is unverified; the first task checks it with
  `npm run check`.

`api.ts` exports:

| Export | From |
|---|---|
| `API_VERSION` (`1`) | new |
| `defineComponentType`, `ExtensionManifest`, `OptionKind`, `ComponentContext`, `ConfigurableElement`, `KeylessResult`, `ComponentPlacement`, `MapViewKind`, `CornerStyle`, `ExpandMode` | registry and config types |
| `findViewElement`, `ViewElement` | `map/viewElement.ts` |
| `PANEL_OPEN`, `PANEL_CLOSE`, `PANEL_REQUEST_OPEN`, `requestPanelOpen` | `sidebar/panelEvents.ts` |
| `appStorageKey(name)` | new: `viewer:<name>:<app>`, where `<app>` is the `?app=` name or `default` |

`appStorageKey("sketches")` and `appStorageKey("bookmarks")` return the keys used today, so no
saved data moves. Extensions pass their own type name, which is unique because folder names
can't clash with built-in types or with each other.

**What the API version covers:** `ComponentContext.app` is the whole `AppModel`. The API
version covers only `map`, `mapElement`, `apiKey`, `geocoding` and `app.errors.report`.
`viewer-api.md` says that other members of `app` may change without a new version.

**Alternatives:**
- A relative import of `src/components/api.ts`. It depends on how deep the folder sits.
- A workspace package. It needs a package manager setup for what is one file.

### D5. Corner styling by class, set from `cornerStyle`

- **Classes:** the stage adds `viewer-corner-button` or `viewer-corner-panel` to an element it
  puts straight into a corner stack, according to its type's `cornerStyle`. An `arcgis-expand`
  wrapper always gets `viewer-corner-button`.
- **CSS:** the two tag lists in `style.css` are replaced by those two classes. The expand rule
  becomes `.corner-stack > arcgis-expand > .viewer-corner-panel`.
- **Built-in values:**
  - `button`: `home`, `locate`, `track`, `zoom`, `search`, `navigation-toggle`, `fullscreen`,
    `coordinate-conversion`.
  - `panel`: `legend`, `layer-list`, `basemap-gallery`, `directions`, `print`, `bookmarks`,
    `measure`.
  - None: `basemap-toggle`, `compass`, `scale-bar`, `sketch`. These are absent from today's
    lists.
- **Unchanged:** the coordinate conversion's `max-width` rule stays by tag. It works around
  that SDK component's width and isn't a corner style.
- **To check:** the expand rule now also gives a minimum width to SDK panels in an expand.
  The SDK already sizes them about that wide. If the browser check shows any difference, the
  rule is limited with `:not([class*="arcgis-"])`. Only the elements that the stage creates
  carry the class, so the risk is small.

- **Found during implementation (task 3.2):**
  - Neither the SDK's slotted rules nor ours capped height, so a tall panel-style component
    ran off the map. The corner stack is now capped at the viewport height less the gutters,
    and panel-style items shrink to share it and scroll.
  - Panel-style items use `box-sizing: border-box`, so a component's padding doesn't widen
    it.
  - Inside an expand, the stage gives the panel class only to non-SDK elements, rather than
    using a `:not(...)` selector.

  None of this changes built-in types with normal content (notes.md, group 3).

`cornerStyle` was chosen over a `shadow` flag plus a `width` flag because those two always go
together in the current rules.

### D6. Built-in names come from one JSON list

The scaffolder is plain Node, so it can't import `registry.ts`, which pulls in SDK modules.

- `src/components/builtInTypes.json` lists the built-in type names.
- `registry.ts` imports the list and, in dev, logs an error at startup if it differs from
  `COMPONENT_TYPES`' built-in keys.
- The scaffolder reads the same file.

**Alternatives:**
- Parsing `registry.ts` with a regex. It breaks on formatting changes.
- Raising the engine requirement so Node can run `.ts` directly. Importing the registry
  would still pull in browser-only SDK modules.

### D7. The scaffolder

`scripts/new-component.mjs` is run by `npm run new:component`.

- **Dependencies:** none. It uses `node:readline/promises` for questions, `node:util`'s
  `parseArgs` for flags, and `node:fs`/`node:path` for files.
- **Steps:**
  1. Read the answers.
  2. Render every file in memory.
  3. Check that the target folder still doesn't exist.
  4. Write to `extensions/.new-<name>-<random>/` and rename it to `extensions/<name>/`, so
     a failure never leaves half a folder.
  5. Edit the app config last. If that fails, the folder stays and the error says to add the
     entry by hand.
- **Templates:** they live in `scripts/component-template/` (`component.ts.tpl`,
  `index.ts.tpl`, `Element.ts.tpl`, `README.md.tpl`).
  - `{{name}}`, `{{Name}}` (PascalCase class), `{{tag}}`, `{{heading}}` and `{{icon}}` are
    replaced.
  - `//#if follows` … `//#endif` blocks are kept or dropped. For Markdown it is
    `<!--#if … -->`. The flags are `follows`, `saves`, `configure`, `corner`, `expand` and
    `options`.
  - Output always uses LF line endings.
- **Questions and defaults:**

  | Question | Flag | Default |
  |---|---|---|
  | Name | `--name` | (none) |
  | Panel heading | `--heading` | Name in sentence case (`trail-report` -> "Trail report") |
  | Calcite icon | `--icon` | `code`, checked against `@esri/calcite-ui-icons/docs/icons.json` when it is present |
  | Placements | `--placements panel\|corners\|both` | `both` |
  | Corner look (asked if corners) | `--corner-style button\|panel\|none` | `panel` |
  | Expand (asked if corners) | `--expand` / `--no-expand` | yes |
  | Views | `--views 2d\|3d\|both` | `both` |
  | Options (repeated) | `--option name:kind[=default]` | none |
  | Follows its container | `--follows` | no |
  | Saves data per app | `--saves` | no |
  | Converts options (`configure`) | `--configure` | no |
  | Add to app | `--app <name>` | none |

- **Option kinds:** every `OptionKind` is offered. On the command line, `oneOf(a|b)`,
  `integer(1..10)` and `listOf(a|b)` carry their values; interactively, the scaffolder asks for
  them. A default is asked for the scalar kinds, `basemap`, `oneOf` and `integer`, and checked
  the way validation would check it.
- **Generated element:** each option becomes a setter that renders, as `greeting` does in
  `hello-world`.
- **The `follows` and `saves` blocks:**
  - `follows` adds a status line that reads "Open" or "Closed", driven by `PANEL_OPEN` and
    `PANEL_CLOSE`.
  - `saves` adds a `calcite-input-text` note stored under `appStorageKey(name)`, with
    try/catch around storage.
  - Each block has a `// Your code:` comment where the developer's logic goes.
- **Adding to an app:**
  - The choices are `public/apps/*.json` except `index.json`, each labeled with its
    `app.title`.
  - The entry is `{ "id": <name or name-N>, "type": <name> }`. If the type can't go in a
    panel, it gets `"placement": "top-right"`, plus `"expand": true` when the type accepts
    expand.
  - It is inserted as text, on one line, after the last element of the top-level
    `components` array, with that element's indentation. The rest of the file is untouched.
    A small string-aware scanner finds the array.
  - The result is parsed again before writing, and the write is refused if it doesn't parse.
- **Cancelling:** Ctrl+C (`SIGINT` or readline `close`) exits with code 130 before anything is
  written.

**Alternatives:**
- `@clack/prompts` or `inquirer`. Nicer prompts, but a new dependency for a script that's run
  rarely.
- Copying `hello-world` and renaming it. Optional features can't be left out of a copy
  cleanly, and the template's demo code would come along.

### D8. Docs layout

`docs/components/` holds the files proposal.md lists.

- `manifest.md`, `option-kinds.md` and `viewer-api.md` are references, with one section per
  field, kind or export.
- `sharing.md` has one troubleshooting entry per skip reason from D3, with the exact message
  text.
- **Recommended setup: fork the viewer.** `sharing.md` leads with it, and `README.md`'s
  "where to start" links to it.
  - Developers fork this repository, add their components under `extensions/` and commit
    them to the fork.
  - To update, they pull upstream. Upstream changes land in `src/`, `docs/` and the
    built-in `extensions/hello-world/`, so a merge rarely touches their folders.
  - A short section covers the conflicts that can still happen (`package.json`, sample apps
    in `public/apps/`) and `apiVersion` changes after a pull.
  - Sharing a single component with someone on another fork is still "copy the folder".
  - Cloning a separate components repo inside `extensions/` isn't supported or documented in
    this change. It would need nested discovery, a `.gitignore` rule and SDK deduplication,
    which is left for a later change if it's wanted.
- `getting-started.md` shows a real scaffolder run (the questions and the answers) and a manual
  copy of `hello-world`.
- `docs/custom-components.md` is deleted rather than left as a stub. Every link to it (README,
  `docs/configuration.md`, code comments) is updated, and a grep checks none
  remain.

## Risks / Trade-offs

- [The viewer API could freeze internals too early] → It re-exports only what three real
  components need, and `ComponentContext.app` is covered only in part (D4). Additions don't
  need a new version; removals and renames do.
- [A manifest that imports its element statically puts the element in the main bundle] → The
  template, the scaffolder and `manifest.md` all use the lazy `load`. Nothing enforces it.
- [Hand-written JSON insertion could break an unusual app config] → The result is parsed
  before writing, and nothing is written if it fails. The entry is always printed, so it can
  be added by hand.
- [A watched `extensions/` could cause reload loops if a tool writes there in dev] → Only
  folder add/remove and `component.ts` add/remove trigger a reload.
- [`paths` without `baseUrl` under TypeScript 6 is unverified (D4)] → If it doesn't work, use
  `baseUrl: "."`, if TypeScript 6 still accepts it, or a `"viewer"` declaration module in
  `src/vite-env.d.ts` that re-exports `./components/api.ts`.
- [Folder order decides which of two folders claiming one tag wins] → It's deterministic
  (alphabetical), and the loser's message names the winner.

## Migration Plan

- **Viewer users:** no change. Configs and saved data are the same.
- **Developers who added a type under `src/components/custom/`:**
  1. Move the folder to `extensions/<name>/`.
  2. Add a `component.ts` made from the old registry entry, with `apiVersion: 1`.
  3. Switch internal imports to `"viewer"`.
  4. Delete the registry entry.

  `docs/components/sharing.md` has a "Moving from `src/components/custom/`" section with
  these steps.
- **Rollback:** revert the change. Nothing is stored or migrated.
