# Tasks

No automated tests are written, updated or run in this change. Each group is verified with a
typecheck (`npm run check`) and the named checks from the `branding` spec delta, on the dev
server. Set the system mode with the browser's color-scheme emulation, light or dark.

## 1. Follow the system by default (`branding`: "The viewer follows the system's light or dark mode by default", "The page is in the system's mode before the config loads"; design D1)

- [x] 1.1 Add `class="calcite-mode-auto"` to `<html>` in `index.html`. Verify on the dev server with the shipped config and no `app.mode`: the checks "Dark system", "Light system" and "System switches while the viewer is open".
- [x] 1.2 With a temporary local config that fails validation (not committed), verify "Config error on a dark system".

## 2. `app.mode` (`branding`: "`app.mode` forces light or dark", "The page is in the system's mode before the config loads"; design D2, D3)

- [x] 2.1 Add `ColorMode` (`"auto" | "light" | "dark"`) and `ViewerConfig.app.mode` (always set) in `src/config/types.ts`, and `mode: "auto"` in `DEFAULTS.app`. Validate `app.mode` in `validateConfig`: anything other than the three strings is an error at `app.mode`, `Expected "auto", "light" or "dark".` Verify: `npm run check` passes, and the checks "Not an allowed value" (`"night"`) and "Wrong type" (`true`) show the error notice.
- [x] 2.2 Add `applyMode(mode)`, which removes the `calcite-mode-*` classes from `document.documentElement` and adds `calcite-mode-<mode>`. Call it in `src/main.ts` beside `applyTheme`, before `createMap`. Verify: `npm run check` passes, and the checks "Dark on a light system", "Light on a dark system" and "Forced mode before the first frame" (with a throttled network, so the config loads slowly).
- [x] 2.3 Set `"app": { "mode": "dark" }` in one app config the Apps panel lists, temporarily if it shouldn't ship that way. Verify "Each app has its own mode", and that opening the default app again shows it in the system's mode.
- [x] 2.4 Document `app.mode` in `docs/configuration.md`:
  - A row in the Settings table.
  - A "Light and dark mode" section after "Theme": the default follows the system, live; `"light"` restores the old always-light look; the basemap doesn't change, so a neutral basemap suits both modes; the theme colors are the same in both modes.

  In the "Theme" section, change "keep Calcite's colors" to say they follow the mode. Verify the example JSON in the new section passes validation when pasted into a config on the dev server.

## 3. Theme and components in dark mode (`branding`: "Theme colors are the same in both modes"; design D4, Risks)

- [x] 3.1 With the shipped config (themed `#1f6f8b`, opacity 0.85) and the system set to dark, at 1280×800, verify "Themed in dark mode". Then check the 375×667 bottom bar the same way.
- [x] 3.2 In dark mode, open every built-in panel and its component (Search with its suggestion menu, Directions, Layers, Legend, Basemaps, Sketch, Print, Apps), a feature popup docked and undocked, the attribution bar, and each map control. Note anything still drawn in light colors in `notes.md` in this change. If there is any, stop and raise it before working around it (design Risks: don't import `@arcgis/core`'s fixed-mode theme CSS).
- [x] 3.3 In dark mode, check that Sketch's "Black" swatch can be seen against the panel. If it can't, give the swatches a `--calcite-color-border-1` border in their component's CSS. Verify in both modes on the dev server.

## 4. Integration

- [x] 4.1 Run `npm run check` and `npm run build`, and verify both pass. Then reload the dev server with the shipped config in light and dark mode and confirm nothing else looks different from before the change in light mode.

## Workflow follow-up

- When archiving, update the `## Purpose` of `openspec/specs/branding/spec.md` to mention light and dark mode alongside the title box and theme color.
