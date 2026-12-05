# Design

## Context

The scaffold change established the current startup path:
- `src/main.ts`: load config, then validate, then credentials, then create the map.
- `src/config/validate.ts`: one hand-written validator that returns `{ config, errors, warnings }`.
- `src/map/createMap.ts`: creates `arcgis-map` and `arcgis-zoom`, and watches for failures.
- `src/ui/notices.ts`: Calcite notices.

`layers` and `components` are validated only as arrays.
SDK facts below were checked against the installed 5.2 typings unless marked **Unverified**.

## Goals / Non-Goals

**Goals:**
- One startup pipeline that later changes extend by registering things, not by editing it.
  Later changes register component types, hooks, and panel rendering.
- Every layer and component problem is caught by validation where possible. What can't be caught
  is reported at runtime, without taking the viewer down.

**Non-Goals:**
- Rendering `panel` components (`add-sidebar-shell`) and other component types (`add-map-controls`).
- Signing in to load private portal items (`add-location-services-auth`). A private item
  fails to load and is reported like any other failure.
- Applying the API key to operational layers. The key stays scoped to basemap styles.
- Publishing a JSON Schema for editor autocompletion.
- Layer list, table of contents, editing, and 3D.

## Decisions

### D1. Startup pipeline gains two stages
`main.ts` runs these stages in order:
1. Resolve the config name (D8).
2. Load.
3. Validate every section.
4. Apply credentials and proxy (D9).
5. Create the map.
6. Create the layers.
7. Wait for the layers to settle (D5).
8. Create the components (D6).

The app model (D7) is created before step 5 and filled as stages complete. Each stage is its
own module (`src/layers/`, `src/components/`, `src/app/`), so `main.ts` stays a short sequence.

### D2. Validation stays hand-written, split by section
`validateConfig` delegates to the section validators `layers.ts`, `components.ts`, and
`request.ts`, plus the existing checks. Each section validator returns problems with full
paths.
- The validators receive the hook and component registries, so they can check names and option
  kinds.
- Unknown keys inside a layer or component entry, outside `options`, warn the same way unknown
  top-level settings do.
- *Alternative:* JSON Schema with Ajv, or Zod. The schema is now about 40 fields. Hand-written
  still gives the exact path and message wording the specs use, with no dependency. Revisit if
  the schema doubles again.

### D3. Layer factory with lazily loaded classes
A table maps each config type to an SDK class, loaded by dynamic `import()`:

| Config type | SDK class |
|---|---|
| `feature` | `FeatureLayer` |
| `map-image` | `MapImageLayer` |
| `vector-tile` | `VectorTileLayer` |
| `tile` | `TileLayer` |
| `geojson` | `GeoJSONLayer` |
| `imagery` | `ImageryLayer` |

This way an unused type costs nothing at startup. Each layer is constructed with these
properties:
- `id` (the config `id`, so `map.findLayerById` and the model agree);
- `url`, or `portalItem: { id }` (portal items use `esriConfig.portalUrl`, which is already set
  from `portal.url`);
- `title`, `visible`, and `opacity`;
- the spread of `options`.

Two details:
- A relative `geojson` URL is resolved against the config file's URL.
- **Draw order:** `map.layers` index 0 draws at the bottom, so the viewer adds the entries in
  reverse. The first entry ends up on top.

**Popups:** for `feature`, `geojson`, and `imagery`, the viewer sets
`defaultPopupTemplateEnabled: true` unless `popupEnabled` is `false`, in which case it sets
`popupEnabled: false`. The installed typings confirm the property on those three classes and
not on `MapImageLayer`.
- **Unverified:** that `arcgis-map` opens its default popup for these layers without extra
  setup. Check this in the first popup test. If extra setup is needed, it is a component
  attribute, and no spec change follows.

The factory is passed into the layer stage, so Vitest can use fake layers. Constructing real
SDK layers in Node is avoided.

### D4. Hooks are a compiled-in registry
`src/extensions/hooks.ts` exports `Record<string, LayerHook>`, where
`LayerHook = (layer, context) => void | Promise<void>` and `context` holds the app model and
the layer's config entry.
- `preLoad` runs after construction and before the layer is added to the map. `onLoad` runs
  after `layer.load()` resolves.
- A hook that throws or rejects is caught and reported on the error channel. The layer stays
  on the map.
- The registry ships empty. Tests inject their own. `docs/extensions.md` shows how to add one.
- *Alternative:* runtime module URLs. Rejected (user decision): it runs code named by a JSON
  file.

### D5. Settling: all layers, at most 15 seconds
After adding the layers, the stage waits for every layer's `load()` to settle, or for 15
seconds, whichever comes first. Then:
- **Rejected:** the layer is reported on the error channel, and its `id` is listed in one
  closable `calcite-notice kind="warning"` (id `layer-errors`).
- **Still pending at 15 s:** reported as "not loaded yet" the same way. If it loads later, its
  `onLoad` hook still runs.

`load()` covers layer metadata. Tile or feature fetch errors after load are out of scope for
this change.

### D6. Component registry and placement
`src/components/registry.ts` maps a type name to three things: a tag, a lazy `import()`, and the
options the type supports, each with a kind (`string`, `number`, `boolean`, `layer`, or
`layer[]`). This change registers one type:

```
home → arcgis-home, options { icon: string }
```

Placement:
- **Corner:** the viewer creates the element, sets its supported options as properties, sets
  `slot` to the corner, marks it with `data-component-id`, and appends it to `arcgis-map` in config
  order. It doesn't use the DOM `id`, which would clash with page ids such as `notices`.
- **`none`:** the element is appended to `arcgis-map` with `hidden`, so it still binds to the
  view.
- **`panel`:** the element isn't created. The stage logs one console warning listing the panel
  component IDs.

Option kinds:
- `layer` and `layer[]` options are resolved from config IDs to the created layers. Validation
  has already rejected unknown IDs.
- Unsupported options are dropped, with one warning each.
- The registry is passed into validation and creation, so Vitest can add a test type with a
  `layer[]` option. No shipped component uses layer references yet.

Two points that were unverified when this was written:
- **Resolved (no):** `arcgis-home`'s `label` doesn't set the button's accessible name in 5.2.
  It stays "Home". So `home` supports only `icon`, and the supported-option scenario uses it.
- That a hidden, slot-less component still binds to the map's view. The "Headless component"
  scenario checks this.

### D7. App model: a plain class over the view
`AppModel` holds the `view`, the layer and component entries, and the error channel.
- `extent`, `center`, `zoom`, and `scale` are getters that read from `view`.
- `watch(name, callback)` wraps `reactiveUtils.watch(() => this[name], callback)`. This gives
  `window.app` users in tests and the console a way to watch without importing the SDK.
- `getLayer(id)` and `getComponent(id)` return `{ entry, layer }` and `{ entry, element }`, or
  `undefined`.
- The error channel offers `report({ source, message, error? })` and `subscribe(callback)`,
  which returns an unsubscribe function.
- **Unverified:** that `reactiveUtils` tracks reads made through a plain getter. It should,
  because tracking follows Accessor property reads during evaluation. A Vitest test against a
  real `Accessor` confirms it. If tracking fails, the getters move to an `Accessor` subclass;
  the API doesn't change.
- With `debug: true`, `main.ts` assigns `window.app` and subscribes a console logger that
  writes `console.error("[viewer]", source, message)`.
- **Key safety:** reports pass through a redactor that replaces the API key with
  `[redacted]` before any subscriber sees them. SDK error messages can contain request URLs.

### D8. `?config=` resolved before loading
`loadConfig` reads `config` from `location.search`.
- **No parameter:** it loads `config/viewer.json`, as today.
- **A name matching `^[A-Za-z0-9_-]{1,64}$`:** it loads `config/<name>.json`, resolved against
  the base URL.
- **Anything else:** it returns a failure naming the `config` parameter without fetching.
  `main.ts` then shows the existing config-error notice.

The loaded config's URL is kept on the load result; D3 needs it for relative GeoJSON URLs.

### D9. Proxy applied before the map exists
- `request.proxyUrl` is assigned to `esriConfig.request.proxyUrl`.
- Each rule is passed to `urlUtils.addProxyRule({ urlPrefix, proxyUrl })`.
- A relative proxy path is resolved against the page's base URL first.
- Validation:
  - `proxyUrl`: an absolute https URL, or a path without a scheme on the viewer's own site.
  - `urlPrefix`: an absolute http or https URL. It only matches requests; it doesn't send
    any.
- The SDK requests the proxy as `<proxyUrl>?<original URL>`. The Playwright scenario
  intercepts that path.
- **Unverified:** whether GeoJSONLayer requests honour proxy rules. The data is fetched in a
  worker. If they don't, the proxy scenario uses a `feature` layer with stubbed service JSON.

### D10. Test strategy
- **Playwright:** layers come from GeoJSON fixtures in `e2e/fixtures/`, served by route
  interception. This makes the tests deterministic and keeps them off live services.
  - Debug-mode tests serve a config with `debug: true` and use `window.app`.
  - Slow, failing, and hanging layers use delayed, 404, and never-fulfilled routes.
- **Vitest:** covers validators, the layer stage (with fake layers), hooks, the component
  registry and layer references (with a test type), the error channel, and redaction.
- **Live check:** the "Live services" scenario is a named manual check against public Esri
  sample services, recorded in the change notes. It isn't automated because those services
  aren't ours to depend on in CI.

## Risks / Trade-offs

- **[`options` pass-through isn't validated, so a typo is silently ignored by the SDK]** →
  Documented in `docs/configuration.md`. Credential keys inside `options` are still rejected by
  the existing any-depth rule. Revisit with a JSON Schema.
- **[Default popup behaviour on `arcgis-map` is unverified (D3)]** → The first popup test
  settles it. Any fix is a component attribute.
- **[Esri sample services can be slow or down]** → Only the manual live check uses them. If a
  service is down, record that and use another public service of the same type.
- **[15 s settle cap makes a dead layer delay components that long]** → It is an upper bound;
  normal layers settle in well under a second against fixtures. The cap matches the scaffold
  change's map-ready timeout.
- **[Six lazily imported layer classes add chunks]** → They load only when configured. The
  existing `chunkSizeWarningLimit` already covers SDK chunk sizes.
- **[Component registry grows with each later change]** → Each registration is one table entry
  plus its options, so later changes don't touch the pipeline.

## Migration Plan

Existing configs stay valid. `layers: []` and `components: []` mean none, and `debug` and
`request` are optional. The shipped default config adds a `home` component at `top-left`, so the
default viewer shows the proof component. Nothing is deployed yet, so there is no rollback
concern.

## Open Questions

- Should `panel` become the default placement once the sidebar exists? Deferred to `add-sidebar-shell`. Making `placement` optional later doesn't
  break any config.
