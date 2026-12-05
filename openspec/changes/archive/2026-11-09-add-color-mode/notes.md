# Notes

Checks run on the dev server (Vite, `localhost:5173`) with Playwright driving Chromium, using
color-scheme emulation for the system mode. Temporary configs were served by route overrides,
so none were written to `public/apps/`.

## Group 1 and 2

| Check | Result |
|---|---|
| Dark system | Pass. Page `rgb(33, 33, 33)`, title box `rgb(43, 43, 43)` with `rgb(255, 255, 255)` text; zoom and icon bar `rgb(43, 43, 43)`; Legend panel dark. |
| Light system | Pass. Page `rgb(247, 247, 247)`, title box `rgb(255, 255, 255)` with `rgb(20, 20, 20)` text. |
| System switches while the viewer is open | Pass. Title box, icon bar, zoom and the open Legend panel switch to dark with no reload; the panel stays open; the basemap is the same object. |
| Config error on a dark system | Pass. Page `rgb(33, 33, 33)`, `<html>` still `calcite-mode-auto`, notice drawn in Calcite's dark danger colors. |
| Not an allowed value (`"night"`) | Pass. `app.mode: Expected "auto", "light" or "dark".` |
| Wrong type (`true`) | Pass. Same message. |
| Dark on a light system | Pass. Page `rgb(33, 33, 33)`, title box `rgb(43, 43, 43)`. |
| Light on a dark system | Pass. Page `rgb(247, 247, 247)` at start, after switching the system to light, and back to dark. |
| Forced mode before the first frame | Pass. Config delayed 3 s. The loading page was light (system); every color the title box and the icon bar had, from the moment each was added to the DOM and on every animation frame after, was dark. |
| Each app has its own mode | Pass. `field-notes` served with `"mode": "dark"`, light system: default app light, Field Notes opened from the Apps panel dark (`calcite-mode-dark`), default app opened again from the Apps panel light. |
| Docs example (`docs/configuration.md`, "Light and dark mode") | Pass. Pasted into the default config: no notice, page dark. |

## Group 3: dark mode

- **Themed in dark mode, 1280×800:** pass. Icon bar and title box `rgba(31, 111, 139, 0.85)`
  with the sidebar closed; icon bar `rgb(31, 111, 139)` with Legend open; title text and icons
  `rgb(255, 255, 255)`; Legend panel header `rgb(43, 43, 43)`. The panel's body below its
  content is `rgb(33, 33, 33)` (`--calcite-color-background`), the dark counterpart of the
  `rgb(247, 247, 247)` it has in light mode. That layout is unchanged from before.
- **375×667:** pass. Bottom bar and title box `rgba(31, 111, 139, 0.85)`, white text; the open
  Legend panel above the bar is dark.
- **Every panel in dark mode:** Search (with its suggestion menu), Directions, Layers, Legend,
  Basemaps, Sketch, Print and Apps all draw in Calcite's dark colors. The basemap thumbnails
  are images of the basemaps, so they look the same in both modes.
- **Popup:** opened with `arcgis-map.openPopup()`, docked and undocked: header, actions and
  content dark in dark mode, light in light mode.
- **Attribution bar:** the SDK adds its own `calcite-mode-dark` / `calcite-mode-light` class to
  `.esri-attribution`, following the page: `rgba(33, 33, 33, 0.65)` with light text in dark mode,
  `rgba(247, 247, 247, 0.55)` with dark text in light mode.
- **Map controls** (home, locate, zoom): dark.
- **Nothing was still drawn in light colors**, so no workaround was needed and `@arcgis/core`'s
  theme CSS stays out.

## 3.3 Sketch's Black swatch

`calcite-swatch` already outlines its color: `rgb(191, 191, 191)` in dark mode and
`rgb(74, 74, 74)` in light mode. The Black swatch (`#1a1a1a`) is clearly visible against the
dark panel, so no border was added.

## 4.2 Integration

- `npm run check` and `npm run build` pass; `dist/index.html` keeps `class="calcite-mode-auto"`.
- **Light mode unchanged:** with the shipped config on a light system, at 1280×800 and
  375×667, the page was screenshotted with the sidebar closed and with each panel open (Search,
  Directions, Layers, Legend, Basemaps, Sketch, Print, Apps). Each was screenshotted again in the
  same page with the mode class removed from `<html>`, which is the page as it was before this
  change. All 18 pairs were byte-identical.
- Dark mode with the shipped config looks as described under group 3.
