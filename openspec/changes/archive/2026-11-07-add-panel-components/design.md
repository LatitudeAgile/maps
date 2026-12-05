# Design

## Context

- **Component stage:** `createComponents` (`src/components/createComponents.ts`) creates
  each registered type and assigns each option directly to the element as a property. The
  only per-kind conversions are layer references and `basemap` IDs (`resolveOption`). Panel
  components get `referenceElement` set to the map.
- **Keyless guard:** `leaveOutKeyedToggles` (`src/map/chooseBasemap.ts`) drops basemap
  toggles whose next basemap needs a key. `main.ts` calls it before the component stage and
  writes one console warning for each component it drops.
- **Key handling:** `applyApiKey` sets only `esriConfig.apiKeys.basemapStyles`. A unit test
  asserts that `apiKeys.scopes` stays empty at startup.
- **Free basemaps:** `src/map/freeBasemaps.ts` builds `hybrid` from `WebTileLayer`s on
  `services.arcgisonline.com`. `resolveBasemap(id)` returns that basemap, or the ID itself.
- **Probes on 2026-11-06, without a key:**
  - `geocode.arcgis.com` answered `findAddressCandidates` and `suggest`.
  - `geocode-api.arcgis.com` refused anonymous access (403).
  - `route.arcgis.com` and `route-api.arcgis.com` answered "Token Required" (499).
  - `sampleserver6.arcgisonline.com/.../NetworkAnalysis/SanDiego/NAServer/Route` solved a
    route.
- **SDK 5.2 typings (confirmed):**
  - `arcgis-search` has `sources`, `includeDefaultSourcesDisabled`, `maxSuggestions`, and
    `popupDisabled`. It has no `apiKey`.
  - `arcgis-directions` has `apiKey`, `layer` (a `RouteLayer`), `unit`
    (`SystemOrLengthUnit`), `searchProperties`, and `useDefaultRouteLayer`.
  - `arcgis-layer-list` has `visibilityAppearance` and `showFilter`.
  - `arcgis-basemap-gallery` has `source` (`LocalBasemapsSource | PortalBasemapsSource`) and
    `activeBasemap`.
- **Where the SDK classes live:**
  - `LocalBasemapsSource` has a non-widget module, `@arcgis/core/basemapGallery/`. The copy
    under `widgets/` is deprecated at 5.2.
  - `LocatorSearchSource` exists only under `@arcgis/core/widgets/Search/`, which this
    project never imports.

## Goals / Non-Goals

**Goals:**
- Each new type is still a registry entry. The component stage gains two generic hooks
  (D2), and no type name appears in it.
- The keyless rules for the toggle, Directions, and the gallery are one mechanism.
- The API key reaches only the route service URL that Directions uses, and nothing else new.

**Non-Goals:**
- Searching configured feature layers. Search finds addresses and places only.
- Saving or printing routes. Directions' save and print buttons are hidden.
- Loading custom components from a URL at runtime. They live in the repository (user choice).
- A portal-driven gallery (`PortalBasemapsSource`), and remembering the chosen basemap.
- OAuth sign-in for secured Enterprise route services. That belongs to the later sign-in
  work.

## Decisions

### D1. New option kinds
- **`url`:** an absolute `https:` URL, checked with `new URL`. Error: "Expected an https URL,
  such as https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer."
- **`basemap[]`:** a non-empty array of basemap IDs. Each item is checked like `basemap`,
  with legacy warnings at `…basemaps[i]`.
- **`{ oneOf: [...] }`:** a string from a fixed list. Error: "Expected one of: …". Used for
  `unit` (the SDK's `LengthUnit` values plus `metric` and `imperial`) and for
  `visibilityAppearance` (`checkbox`, `default`).
- **`{ integer: [min, max] }`:** a whole number in range. Used for `maxSuggestions` (1 to 10).
- **Why object kinds:** `OptionKind` becomes a union of the string kinds and these two
  object shapes. A union keeps validation in one `checkOption` switch, instead of adding a
  named kind for every list of values.

### D2. Two registry hooks: `configure` and `keyless`
- **`configure?(element, options, context)`:** called instead of plain property assignment
  when a type's config options don't map 1:1 to element properties. `context` holds the map,
  the app model, and the API key (or `undefined`). Search, Directions, and the gallery use
  it. Types without `configure` keep plain assignment.
- **`keyless?(options)`:** returns one of:
  - `{ keep: options }`, possibly with options trimmed;
  - `{ leaveOut: reason }`.

  `main.ts` applies it to every entry before the stage when no key is configured. This
  replaces `leaveOutKeyedToggles` (the toggle declares the same rule through the hook) and
  the stage stays free of credential logic.
  - **Toggle:** leaves out when `nextBasemap` is a style ID.
  - **Directions:** leaves out when `routeServiceUrl` is on an ArcGIS routing host.
  - **Gallery:** keeps only the basemaps that need no key, and leaves out when none is left.
- **Alternative rejected: a `needsKey: boolean` flag.** The gallery has to trim its options,
  not just disappear, so a flag isn't enough.

### D3. Search uses plain source objects
- **`configure` sets:**
  - `includeDefaultSourcesDisabled = true`, so the portal's default `geocode-api` source,
    which needs a key, is never used;
  - `sources` to one plain object: `{ url: geocoderUrl, name: "ArcGIS World Geocoding Service", singleLineFieldName: "SingleLine", placeholder: "Find address or place" }`.
- **Why plain objects:** `sources` autocasts plain objects. The SDK reference example
  assigns plain objects to `arcgis-search`, so no `widgets/` import is needed.
  **Unverified** for 5.2: whether the autocast picks a locator source from `url`. Task 1.4
  probes it. Fallback: build the source object with the `locator` property the SDK uses.
- **`geocoderUrl` default:**
  `https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer`.
- **The key:** it is never set on the source. `geocode.arcgis.com` is outside every key
  scope.

### D4. Directions: RouteLayer from config, key by URL scope
- **`configure`:**
  - creates `new RouteLayer({ url: routeServiceUrl })`, adds it to the map, and sets
    `element.layer`;
  - sets `unit` (default `miles`), and `searchProperties` to the same plain geocoder source
    as Search;
  - sets `hideSaveButton`, `hideSaveAsButton`, and `hidePrintButton`.
- **The key, by URL scope:** when a key is configured and the route URL is on an ArcGIS
  routing host (`route-api.arcgis.com`, `route.arcgis.com`), `configure` adds
  `{ token: key, urls: [routeServiceUrl] }` to `esriConfig.apiKeys.scopes`.
  - The component-level `apiKey` isn't used. The docs say it also accompanies geocoder
    requests, and a key without the Geocoding privilege could then break stop search on
    `geocode.arcgis.com`. A URL scope keeps the key on the route service alone. The SDK's
    "Directions component with RouteLayer" sample uses `apiKeys.scopes` this way.
  - **Unverified:** that the scope covers the RouteLayer's metadata and `solve` requests.
    Task 2.2 checks the network log. Fallback: the component's `apiKey`, with the geocoder
    source given `apiKey: null` if the SDK allows it.
- **ArcGIS routing host:** `/(^|\.)route(-api)?\.arcgis\.com$/`. Enterprise route services on
  other hosts get no key, and may need sign-in (see Risks).
- **Default `routeServiceUrl`:**
  `https://route-api.arcgis.com/arcgis/rest/services/World/Route/NAServer/Route_World`.

### D5. Basemap gallery from resolved basemaps
- **`configure`** sets `source = new LocalBasemapsSource({ basemaps })` from
  `@arcgis/core/basemapGallery/LocalBasemapsSource.js`. Each basemap is resolved as follows:
  - free IDs → `freeBasemap(id)`;
  - `osm` → `Basemap.fromId("osm")`;
  - style IDs, and legacy IDs mapped to style IDs → `new Basemap({ style: { id } })`.
- **Free basemaps:** `freeBasemaps.ts` gains `satellite`, `light`, and `dark`, with the
  services, copyrights, and `tile/4/6/3` thumbnails recorded in the add-map-controls design.
  `satellite` leaves `LEGACY_BASEMAP_IDS`.
- **Titles:** Streets (OSM), Satellite + roads, Satellite, Light gray, Dark gray, and the
  style's own title for ArcGIS styles.
- **Unverified, probed in task 3.2:**
  - whether a `style`-only `Basemap` gets a title and thumbnail in the gallery. Fallback:
    `Basemap.fromId(styleId)`.
  - whether the gallery marks the map's starting basemap as current when the map got a string
    ID. Fallback: set `activeBasemap` after the view is ready.

### D6. Layer list
- **Default:** `visibilityAppearance` defaults to `checkbox`. That is the user's requirement;
  the SDK's own default is an eye icon.
- **Other options:** `showFilter` is passed through. Nothing else is configurable yet.
- **Probe:** whether checkbox mode renders `calcite-checkbox` or a Calcite list's own
  selection. Tests click the row's control by its accessible name either way.

### D7. Custom components: in-repo template
- **Location:** `src/components/custom/hello-world/`, with:
  - `HelloWorld.ts`: the `viewer-hello-world` custom element;
  - `format.ts`: pure formatting, unit-tested;
  - `index.ts`: defines the element once;
  - `README.md`: points to the guide.
- **Element:**
  - It extends `HTMLElement`, with a shadow root containing a `calcite-block`, the greeting,
    and center and scale lines. Styles use Calcite tokens only.
  - Its properties are `greeting` and `referenceElement`.
  - On connect, it finds the map as `referenceElement ?? closest("arcgis-map")`, awaits
    `viewOnReady()`, and watches `view.center` and `view.scale` with `reactiveUtils.watch`.
  - On disconnect, it removes the watch handle.
- **Registry entry:** `hello-world` with tag `viewer-hello-world`, option `greeting`
  (`string`, default "Hello, world"), panel "Hello", icon `code` (confirmed in Calcite's
  icon set).
- **Tag prefix:** custom elements use the `viewer-` prefix so they can't collide with
  `arcgis-` or `calcite-` tags.
- **Guide:** `docs/custom-components.md`. Copy the folder, rename the tag and class, add a
  registry entry, declare options with option kinds, use `configure` when options need
  converting, and add a Playwright test.

### D8. Default config, tests, and fixtures
- **Default `viewer.json` panels:** `search`, `directions`, `layer-list` (heading "Layers",
  icon `layers`), `legend`, `basemap-gallery` (heading "Basemaps").
- **Fixtures:**
  - `e2e/fixtures/geocode-<place>-suggest.json` and `geocode-<place>-candidates.json` for
    Denver, Petco Park, and Balboa Park, captured from `geocode.arcgis.com`;
  - `route-service.json` (the NAServer metadata), `route-travelmodes.json`, and
    `route-solve.json`: a two-stop route (1.82 miles) captured once from the San Diego sample
    service, used as captured.

  They are served by route interception at any host, so the tests need no key and no live
  route service.
- **Live tests:** "Live geocoder without a key" and "World route service with a key" are
  tagged `@live`, and skip when `E2E_OFFLINE` is set.
- **Tests that change:**
  - the credentials "Requests to other hosts" test (default config plus a search);
  - the shipped-config Vitest test;
  - the sidebar and default-layout tests, which assume the default panel set;
  - the toggle's "Legacy next basemap" test.

## Risks / Trade-offs

- **[Anonymous geocoding may be throttled or withdrawn]** Mitigation: `geocoderUrl` is
  configurable, and the live test detects a change. Esri's terms allow anonymous geocoding
  only for results that aren't stored; the viewer stores none.
- **[A key without the Routing privilege]** The README's earlier steps created a
  Basemaps-only key, and Directions then fails when it solves. Mitigation: the README steps
  add Routing, and the Directions component's own error message shows. The task 6.3 manual
  check records what the user sees.
- **[A secured Enterprise route service without a key]** It may open the SDK sign-in dialog
  when a route is solved. Mitigation: documented. OAuth sign-in is later work. The default
  config uses the ArcGIS world service, which the keyless guard covers.
- **[Global `apiKeys.scopes` state]** Two Directions components add duplicate scopes.
  Mitigation: add a scope only when its URL isn't already scoped. The startup assertion that
  scopes are empty still holds, because scopes are added in the component stage.
- **[Ten panels crowd the icon bar on phones]** Calcite's action bar collapses overflow into a
  menu. The task 6.3 manual check covers 375 px.

## Migration Plan

- **Additive:** existing configs keep working.
- **`satellite` in a config:** it changes from "legacy, use `arcgis/imagery/standard`" with a
  warning, to the free imagery with no warning.
- **Default config:** gains four panels.
- **Keys:** deployments with a key need the Routing privilege added for Directions.
- **Rollback:** revert the commits.
