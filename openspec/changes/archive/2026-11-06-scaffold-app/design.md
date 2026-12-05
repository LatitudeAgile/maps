# Design

## Context

The repo is the `@arcgis/create -t vite` template:
- SDK packages: `@arcgis/core` 5.1, `@arcgis/map-components` 5.1, `@esri/calcite-components` 5.1.
- Tooling: Vite 8, TypeScript 6 in strict mode.
- `index.html` hard-codes a web map item, a chart, and Search/Legend/Expand.
- `src/main.ts` adds a sample graphic.
- `src/auth/configureOAuth.ts` is an unused OAuth helper.

See proposal.md for why this change exists.

## Goals / Non-Goals

**Goals:**
- A startup path (config, then credentials, then map) that later changes extend without
  restructuring.
- Test harnesses in place, so every later change adds scenarios rather than infrastructure.

**Non-Goals:**
- Layers, widgets, sidebar, debug mode, proxy, `?config=` selection (`port-config-engine`,
  `add-sidebar-shell`).
- Search, Directions, OAuth sign-in, a runtime-supplied API key
  (`add-location-services-auth`).
- Cross-browser test matrix and CI pipeline (final integration change).

## Decisions

### D1. Runtime JSON config in `public/config/viewer.json`
Vite copies `public/` unchanged into `dist/`, so deployers can edit the file after a build.
- *Alternative:* a TypeScript config module, which gives compile-time type checking. Rejected
  because every config change would need a rebuild, and orgs are expected to reconfigure.
- *Consequence:* layer hooks can't be functions in JSON. `port-config-engine` handles
  them with named extension modules.

### D2. Hand-written validator returning a list of problems
`validateConfig(raw): { config, errors[], warnings[] }`, where each problem is
`{ path, message }`. The schema is small: about ten fields in this change. A hand-written
validator gives the exact path and message wording the spec requires, with no dependency.
- *Alternative:* JSON Schema with Ajv, or Zod. Reconsider in `port-config-engine` when the
  layer and widget schema makes hand validation costly. A published JSON Schema would also give
  deployers editor autocompletion.

### D3. Key scoped through `esriConfig.apiKeys.basemapStyles`
This is set only when the key is non-blank.
- **Confirmed:** `apiKeys.basemapStyles` exists since 4.33. Global `apiKey` is lowest in the
  documented resolution order, after class/component keys, `apiKeys.scopes`, and
  `apiKeys.basemapStyles`
  ([access tokens guide](https://developers.arcgis.com/javascript/latest/authentication/access-tokens/)).
- Global `esriConfig.apiKey` is never set, so an org user's later sign-in credential isn't
  shadowed by the demo key on portal requests.
- The Playwright network scenario in `service-credentials` checks this rather than trusting it.

### D4. Fallback decision is made before the map is created
`chooseBasemap(config, hasKey)` returns the configured basemap, or `map.fallbackBasemap` plus a
notice flag, when the configured basemap matches `provider/style` and no key exists. Deciding
up front guarantees zero requests to the basemap styles service without a key, as the spec
requires.
- *Alternative:* try the configured basemap and catch the failure. Rejected: it would send a
  credential-less request and could trigger an IdentityManager sign-in prompt (**Unverified**).
- Legacy basemap IDs such as `streets-vector` aren't in `provider/style` form. The validator
  warns that they're legacy and suggests the `provider/style` equivalent. See Risks.

### D5. Map element created programmatically after validation
`index.html` holds only a `calcite-shell` and a notice region. `main.ts` creates `<arcgis-map>`
and its `<arcgis-zoom slot="top-left">` child after the config passes, then sets `basemap`,
`center`, and `zoom` or `scale` (see D10) as properties. This prevents a map from starting to
load before the config is known, and keeps the "no map on invalid config" requirement
trivially true.
- **Confirmed:** `arcgis-map` supports `basemap`, `center`, and `zoom`, plus `viewOnReady()`
  ([Migrate to components](https://developers.arcgis.com/javascript/latest/migrating-to-components/)).
  `scale` is confirmed in the installed 5.2 typings (`accessor scale: number`).

### D6. Failure detection
After creation, `main.ts` does three things:
- awaits `viewOnReady()` with a 15 s timeout;
- watches the basemap's `loadStatus`/`loadError` with `reactiveUtils`;
- watches `view.readyState` for `map-content-error` and `rendering-error`.

Any of these shows a `calcite-notice kind="danger"`.
- **Confirmed:** `readyState` values exist since 4.32
  ([MapView](https://developers.arcgis.com/javascript/latest/references/core/views/MapView/)).
- **Unverified:** whether `readyState` alone is reached when only the basemap fails while
  `center`/`zoom` are set. That's why the basemap `loadError` is watched too.

### D7. Notices use Calcite
- Config errors and map failures: `calcite-notice kind="danger"`, not closable. It lists each
  `{path, message}`.
- Fallback notice: `calcite-notice kind="warning" closable`.
- Both live in a fixed region above the map. In `add-sidebar-shell` they move to the shell's
  notice slot if one fits better.

### D8. Test harnesses
- **Vitest:** Node environment, unit tests for `validateConfig`, `chooseBasemap`, and key
  parsing. These are pure functions with no SDK imports.
- **Playwright:** Chromium only in this change, run against `vite build` + `vite preview` so
  the D1 "edit after build" scenario is real.
  - `playwright.config.ts` loads `.env.local` through Vite's `loadEnv` to know whether a key is
    present. Key-dependent tests call `test.skip()` without one.
  - Scenarios that edit or break the config use Playwright route interception for
    `config/viewer.json`, rather than mutating files in `dist/`.
- **Scripts:** `test` (Vitest), `test:e2e` (Playwright), `check` (tsc + Vitest).

### D9. Housekeeping
- `.gitattributes` with `* text=auto eol=lf`, then `git add --renormalize .`. This stops the
  CRLF warnings seen on the first commit with `core.autocrlf=true`.
- `.env.example` with an empty `VITE_ARCGIS_API_KEY`. `.env.local` is already gitignored.
- Remove `@arcgis/charts-components`.
- Rewrite the template's demo code.
- Keep `src/auth/configureOAuth.ts`.

### D10. Initial view by zoom or by scale
MapView takes its zoom levels (LODs) from the basemap
([MapView, "Zoom and LODs"](https://developers.arcgis.com/javascript/latest/references/core/views/MapView/)),
so the same zoom number gives different scales on different basemaps. Measured with SDK 5.2
at zoom 5: `arcgis/streets` (512 px vector tiles) is 1 : 9,244,649; `osm` (256 px tiles) is
1 : 18,489,298. At zoom 5 the keyed and fallback maps would open at different scales, the keyed one zoomed
in a level further.
- **Decision:** the config sets the initial view with exactly one of `map.zoom` or
  `map.scale`. Scale is basemap-independent. The default config uses `scale: 18489298`,
  which shows the continental US. That scale is an exact LOD on both basemaps (`osm` level
  5, `arcgis/streets` level 4), so the view doesn't snap to a different scale.
- *Alternative:* treat `map.zoom` as a standard 256 px zoom level and convert it to a scale.
  Rejected: the map's reported `zoom` would then differ from the configured value.
- *Alternative:* zoom only, basemap-relative. Rejected: the default view would depend on
  whether a key is configured.

### Default config (`public/config/viewer.json`)
The shipped default:

```json
{
  "app": { "title": "ArcGIS Sidebar Viewer" },
  "portal": { "url": "https://www.arcgis.com" },
  "map": {
    "basemap": "arcgis/streets",
    "fallbackBasemap": "osm",
    "center": [-98.579404, 39.828127],
    "scale": 18489298
  },
  "services": {},
  "layers": [],
  "widgets": []
}
```

## Risks / Trade-offs

- **[OSM tiles have a usage policy that discourages heavy use]** → The fallback is meant for
  demos and local development only. The fallback notice tells deployers to configure a key. The
  README says so too.
- **[Legacy basemap IDs may need a credential without the fallback catching them]** → The
  validator warns on legacy IDs. If testing shows they also need a key, extend D4 to treat them
  as credential-requiring. That's a code change only; the spec wording already covers
  "requires a basemap credential".
- **[Basemap styles service hostname for the network assertions is unverified]** → Confirm the
  actual request host during implementation (task 5.6) before writing the assertion.
- **[Large SDK chunks trigger Vite size warnings]** → Expected for the SDK. Raise
  `chunkSizeWarningLimit` instead of hand-splitting.
- **[Playwright browser download is about 150 MB]** → Install Chromium only:
  `npx playwright install chromium`.
- **[Zoom is basemap-relative]** → D10: configure `map.scale` for a basemap-independent view.
  Documented in `docs/configuration.md`.
- **[Timing-sensitive scenarios: zoom settling, resize center]** → Wait on the view's
  `stationary`, not on timeouts.

## Migration Plan

There's no deployed version, so there's nothing to migrate or roll back. The change lands on
`main` once its tasks pass.

## Open Questions

- Should deployers be able to supply the API key at runtime, so orgs don't need to rebuild?
  Deferred to `add-location-services-auth`. This change's "no credentials in config" rule is
  then revisited as a MODIFIED requirement.
