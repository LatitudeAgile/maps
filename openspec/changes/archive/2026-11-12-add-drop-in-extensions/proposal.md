# Proposal

## Why

Developers want to share component types with each other by handing over a folder. Today a
component's code sits in a folder, but using one still means editing files outside it:
adding an entry to `COMPONENT_TYPES` in `src/components/registry.ts`, sometimes adding its tag
to the corner rules in `src/style.css`, and importing viewer internals by relative path
(`../../../map/viewElement.ts`, `../../sidebar/panelEvents.ts`, `../../config/load.ts`). A shared
folder therefore comes with paste-this-here instructions, and it breaks when those internals
move. The guide asks developers to copy `hello-world` and rename it in six places by hand, which
is where copies go wrong.

This builds on custom component types, delivered by add-panel-components. It
doesn't change what a component can do, only how one is added and shared. Sharing is between
developers who build the viewer (`npm run dev` / `npm run build`). A deployed `dist/` doesn't
take components without a rebuild.

## What Changes

- **Drop-in folders.** A component type is a folder under `extensions/<name>/` at the
  repository root, with a `component.ts` manifest. The build finds every manifest, and the type
  is available under the folder's name, configured like any built-in type. Adding a folder
  needs no other edit; removing it removes the type.
- **Manifest.** `component.ts` default-exports what a registry entry holds today (tag, lazy
  `load`, options, defaults, placements, views, panel heading and icon, expand support,
  `configure` and `keyless` hooks), plus an `apiVersion` and a `cornerStyle`.
- **Viewer API.** Extension code imports viewer features from `"viewer"`, one module with a
  stable set of exports: finding the map element, the container open/close/request-open
  events, a per-app storage key, `defineComponentType`, `API_VERSION`, and the manifest and
  option types. Its exports change incompatibly only with a new `API_VERSION`.
- **Problems with a folder don't stop the viewer.** A folder whose name clashes with a
  built-in type, whose manifest is missing or invalid, or whose `apiVersion` the viewer doesn't
  support is skipped. The viewer logs why, and a config that uses the skipped type fails
  validation with that reason instead of a plain "unknown type".
- **Corner look from the manifest.** `cornerStyle: "button"` gives a corner component the same
  shadow as the SDK's buttons. `"panel"` also gives it a panel's width and scrolling. The
  stylesheet no longer names component tags for this.
- **Scaffolder (new).** `npm run new:component` asks what the component needs (name, heading,
  icon, placements, corner look, expand, views, options, whether it follows its container,
  saves data per app, or converts options) and writes a folder that builds and shows in the
  viewer. It can also add the component to an app config. Flags answer the same questions
  without prompts. It never overwrites an existing folder.
- **`hello-world` moves** to `extensions/hello-world/` and uses only `"viewer"`. It stays out
  of the default config. `src/components/custom/` is removed. **BREAKING** for anyone who
  added a type under `src/components/custom/` and registered it in `registry.ts`: move the
  folder to `extensions/`, add a `component.ts` and remove the registry entry. The guide
  explains how.
- **Built-ins use the same API.** Measure, Sketch and Bookmarks stay built in. They
  switch to the `"viewer"` API for panel events, finding the map and their storage key, and
  Measure uses `cornerStyle`. This proves the API is enough for real components. Saved
  sketches and bookmarks keep their storage keys, so nothing a user saved is lost.
- **Developer documentation.** `docs/components/` replaces `docs/custom-components.md`. It has
  an overview, getting started with the scaffolder, references for the manifest, option kinds
  and the viewer API, guides (finding the map, container events, saving state, API keys, look
  and feel), and a sharing guide covering compatibility and troubleshooting. The layer hooks
  guide `docs/extensions.md` becomes `docs/layer-hooks.md`, so the name `extensions` means one
  thing. README and `docs/configuration.md` link to the new docs.

## Capabilities

### New Capabilities

- `component-scaffolding`: the `new:component` script: its questions, the flags that answer
  them, the folder it writes, adding the component to an app config, and refusing to
  overwrite.

### Modified Capabilities

- `custom-components`: a custom type is a drop-in folder under `extensions/` with a
  `component.ts` manifest, found by the build. Extension code uses the `"viewer"` API.
  Folders with problems are skipped with a reason. `hello-world` moves there. The guide becomes
  the `docs/components/` set and covers the scaffolder, the manifest, the API and sharing.
- `map-components`: a corner component's shadow and panel sizing come from its type's
  `cornerStyle`, for built-in and custom types alike.

## Impact

- **New:** `extensions/` (with `hello-world/`), `src/components/api.ts` (the `"viewer"`
  module), `src/components/extensions.ts` (discovery), `scripts/new-component.mjs` and its
  templates, `docs/components/`.
- **Changed:** `src/components/registry.ts` (merges discovered types, `cornerStyle` field,
  `hello-world` entry removed), `src/components/createComponents.ts` (corner style class),
  `src/config/validate.ts` (reason for a skipped type), `src/main.ts` (logs skipped
  folders), `src/style.css` (corner rules by class, not tag), `src/components/measure/`,
  `src/components/sketch/`, `src/components/bookmarks.ts`, `tsconfig.json` and
  `vite.config.ts` (the `"viewer"` alias, `extensions` in `include`), `package.json`
  (`new:component` script).
- **Docs:** `docs/custom-components.md` removed. `docs/extensions.md` renamed to
  `docs/layer-hooks.md`. README, `docs/configuration.md` and
  `src/extensions/hooks.ts`'s doc link are updated.
- **Dependencies:** none added. The scaffolder uses Node's built-in `readline`.
- **Users:** no visible change. Apps, configs, saved sketches and bookmarks behave as before.
