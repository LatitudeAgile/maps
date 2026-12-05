# Implementation notes

## Manual check (task 6.2)

### Without a key (2026-11-06, Chromium, `vite build` + `vite preview`)

| Width | Result |
|---|---|
| 1280×800 | Map fills the window at the default view. The warning notice is centered at the top with a visible close button. Zoom buttons at top-left. |
| 375×667 | Map fills the window. The notice is inset to clear the zoom buttons. No document scroll. |
| 375×667, invalid config | The danger notice lists each setting path and message. The URL wraps. No map. |

The first pass found two defects, both fixed in this change:
- **Transparent notices with no status colour.** Calcite's design tokens use CSS
  `light-dark()`. Vite 8's default CSS target lowers it to a polyfill that leaves every
  colour token invalid in production builds. Fixed with `build.cssTarget` (Chrome/Edge 123,
  Firefox 120, Safari 17.5) and guarded by a Playwright test.
- **The notice covered the zoom buttons on phones.** Fixed with an inline-start inset below
  48rem.

### With a key (2026-11-06, ArcGIS Online org key, Basemaps privilege only)

| Width | Result |
|---|---|
| 1280×800 | ArcGIS Streets fills the window. No notice. Esri attribution shown. Zoom buttons at top-left. |
| 375×667 | Same, with no document scroll. |

**Finding (resolved by design D10): `zoom` is basemap-relative.** At `map.zoom: 5`:

| Basemap | Scale | Width at 1280 px |
|---|---|---|
| `osm` | 1 : 18.5 M | ~56° |
| `arcgis/streets` | 1 : 9.2 M | ~28° (a whole level closer) |

The view takes its LODs from the basemap (MapView "Zoom and LODs" docs), and the 512 px
vector style numbers its LODs one level off from the 256 px scheme (measured
`effectiveLODs` level 5 = 1 : 9,244,649). Consequences:
- The keyed default no longer shows the whole US.
- The keyed and fallback maps open at different scales from the same config.

**Re-check after D10 (task 7.4, 2026-11-06, 1280×800).** The default config now uses
`map.scale: 18489298`.

| Build | Basemap | Scale | Reported zoom | View |
|---|---|---|---|---|
| Keyed | `arcgis/streets` | 1 : 18,489,298 | 4 | Continental US, Vancouver to Ottawa, Monterrey to Miami |
| Keyless | `osm` (fallback) | 1 : 18,489,298 | 5 | Same extent |

Both show the continental US. The different reported zoom is expected (D10).

## Key exposure (task 5.6)

A keyed run with `arcgis/streets` (SDK 5.2) attached the key only to the basemap styles
service and the style resources it references:
- `basemapstyles-api.arcgis.com`: style, webmap, and layer definitions
- `basemaps-api.arcgis.com`: vector tiles and glyphs
- `cdn.arcgis.com/sharing/rest/content/items/<id>/resources/`: sprites
- `static.arcgis.com/attribution/`: attribution

The SDK attaches the key to the last two itself. It sent no key to `js.arcgis.com`, any
portal, or any other service. The Playwright test allows exactly these paths.

## Decisions made during implementation

- **Validation beyond the spec's examples.**
  - `map.fallbackBasemap` must not be a `provider/style` ID. A fallback that needs a key
    would send the credential-less request the spec forbids.
  - Each `services.<name>` value must be an absolute https URL, matching `portal.url`.
  - Both rules are documented in `docs/configuration.md`.
- **`esriConfig.portalUrl` is set from `portal.url`** at startup.
- **Both documented global stylesheets are imported:** `@esri/calcite-components/main.css`
  and `@arcgis/map-components/main.css`, per Esri's framework setup docs.
- **Error-detection signals (design D6).** With all external requests blocked, the
  configured `osm` basemap reached `loadStatus: "failed"` and the view reached
  `readyState: "map-content-error"`. Both D6 signals fired, and the error notice appeared in
  about 4 s.
- **Keyless network profile.** Requests go only to the app origin, `*.tile.openstreetmap.org`,
  and `js.arcgis.com`. The SDK fetches its translation strings and icons from that CDN by
  default. Not in this change's scope, but it matters for locked-down Enterprise deployments
  and should be raised in a later change.
