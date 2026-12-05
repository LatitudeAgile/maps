# Proposal

## Why

The viewer is always light. Calcite 5.2 defines every color token as a light and a dark value,
and picks one from the page's color scheme, but the viewer never sets a scheme, so users who set
their system to dark get a bright viewer anyway. Supporting both modes needs a class on the page
and one config setting.

## What Changes

- **Follows the system by default.** With no setting, the viewer follows the user's system
  light or dark preference, and switches when the system does, without a reload. Calcite
  components, map components (`arcgis-*`), the title box, the icon bar, panels, notices and the
  page background all follow. **BREAKING (look only):** existing apps that set nothing now turn
  dark for users whose system is dark. No config needs editing.
- **`app.mode` forces a mode.** `"auto"` (default), `"light"` or `"dark"`. Any other value fails
  validation at `app.mode`. Each app in the Apps panel has its own mode; opening another app
  loads its mode with it.
- **No flash while loading.** The page starts in `auto` before the config loads, so the loading
  page and startup notices (including config errors) already match the system. An app that
  forces the other mode switches before the map and sidebar are drawn.
- **Unchanged:** `app.theme` colors the icon bar and title box the same in both modes, and its
  contrast check is unchanged. The basemap is the author's choice; the viewer doesn't change it
  for the mode. There is no user control to switch modes in the viewer.
- **Docs.** `docs/configuration.md` gets `app.mode` and a note that a neutral basemap suits
  both modes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `branding` (new requirements only; existing ones are unchanged):
  - The viewer follows the system light or dark mode by default, live.
  - `app.mode` forces light or dark, and is validated.
  - The page is in the system's mode before the config loads.
  - The theme colors are the same in both modes.

## Impact

- **Code:**
  - `index.html`: `calcite-mode-auto` on `<html>`.
  - `src/config/validate.ts`, `src/config/types.ts`: validate `app.mode`, default `"auto"`.
  - `src/ui/theme.ts` (or a small `src/ui/mode.ts`) and `src/main.ts`: apply the mode class
    before anything themed is created.
  - `src/style.css`: no change expected; every viewer color already comes from Calcite tokens
    or the theme.
- **Docs:** `docs/configuration.md`.
  `docs/custom-components.md` already tells authors to use Calcite tokens so their components
  work in both modes.
- **Look:** the light tab bar stays the light-mode look.
- **Tests:** no new or updated tests. Checks are named manual checks in the dev server.
- **Dependencies:** none. Uses Calcite 5.2's `calcite-mode-auto`, `calcite-mode-light` and
  `calcite-mode-dark` classes.
