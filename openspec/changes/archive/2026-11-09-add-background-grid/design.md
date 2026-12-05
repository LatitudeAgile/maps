# Design

## Context

- The page background is set on both `html` and `body` in `src/style.css`, as
  `var(--calcite-color-background)`, which in Calcite 5.2 is `light-dark(#f7f7f7, #212121)`.
  `--calcite-color-surface-1` has the same value.
- The color mode is a class on `<html>`: `calcite-mode-auto`, `calcite-mode-light` or
  `calcite-mode-dark` (add-color-mode, add-settings). Each class only sets `color-scheme`
  (`light dark`, `light`, `dark`), and Calcite's tokens resolve through `light-dark()`.
  `index.html` sets the class before first paint, and `src/ui/theme.ts` swaps it later.
- `calcite-shell` paints its host in `--calcite-color-foreground-1` (`#ffffff` light,
  `#2b2b2b` dark), and it fills the window. So today the page's visible color is the shell's,
  not the `html` background's `#f7f7f7` / `#212121`. This was found while applying task 1.1,
  and D4 covers it. `arcgis-map` has no host background, and the 2D view's canvas is
  transparent where it has no tiles (checked in the browser).

## Goals / Non-Goals

**Goals:**
- One rule that covers all three mode classes, and live switches, with no JavaScript.

**Non-Goals:**
- A config option to turn the grid off or change it. Nothing asks for one, and it can be
  added later without changing this rule's shape.
- Moving the grid with the map. Like the old image, it is fixed to the page.
- Overriding a web map's own `background` color. Where an app's map sets one, the map
  covers the grid.

## Decisions

### D1. Line colors use `light-dark()`, not mode selectors

The grid's four gradient layers take their colors from `light-dark()`:
`light-dark(rgb(0 0 0 / 4%), rgb(255 255 255 / 4%))` for the 16 px lines and the same at 10%
for the 80 px lines. `light-dark()` follows the element's `color-scheme`, which the
`calcite-mode-*` classes already set, so `calcite-mode-auto` follows the system, and a class
swap or system switch restyles the grid like every Calcite token.

Alternatives:
- **Selectors per mode** (`.calcite-mode-dark`, `.calcite-mode-light`, plus a
  `prefers-color-scheme` query for `.calcite-mode-auto`): three rules where one does, and
  they repeat what `color-scheme` already decides. The suggested `.calcite-dark` and
  `:root[color-scheme="dark"]` selectors match nothing here: the first is Calcite 1.x's class
  name, and `color-scheme` is a CSS property, not an attribute.
- **Line colors mixed from a Calcite token** (for example `color-mix()` with
  `--calcite-color-text-1`): follows the mode too, but the text token isn't pure black or
  white, so the line colors would drift from the chosen 4% and 10% values whenever Calcite
  retunes text color.

`light-dark()` adds no browser requirement: Calcite 5.2's tokens already depend on it.

### D2. The grid goes on `html`, and `body` stops painting a background

`html` keeps `background-color: var(--calcite-color-background)` and gains the
`background-image` and `background-size`. `body` drops its `background-color`, so the page
background is defined once and the `html` background shows through it.

If `body` kept its opaque background it would cover the `html` grid, since `body` fills the
window (`height: 100%`). Drawing the grid on both would also work, but it would define the
same background twice.

On `html` rather than on `arcgis-map` (decided in exploration): the grid shows from the first
frame and on the config-error screen, where no map element exists.

### D3. 16 px and 80 px cells

The 16 px minor and 80 px major cells (five minor cells to each major cell) are close to the
old tile's proportions, and fit Calcite's 4 px / 8 px spacing scale. Each gradient draws its
1 px line at the start of its tile, so lines fall at multiples of 16 px and 80 px from the
page's top-left corner. At those points the minor and major layers both draw, which only
makes the 80 px lines a little stronger.

### D4. `calcite-shell` doesn't paint a background

`calcite-shell { background-color: transparent; }` in `src/style.css`. A page style on the
host overrides the component's `:host` rule. The shell then shows the `html` background and
grid through it, and the visible page color becomes Calcite's background color, `#f7f7f7`
light and `#212121` dark. Before this change it was the shell's `#ffffff` and `#2b2b2b`.
These are the colors the `branding` color-mode scenarios already state, and the user chose
this over keeping the old color (decided while applying).

Alternatives:
- **Draw the grid on the shell instead of `html`:** same look, but the page background
  would then be defined on a Calcite element, with `html` still needing its own color for the
  frames before the shell is defined.
- **Keep the old visible color** (`html` set to foreground-1 under the grid): keeps today's
  look, but differs from the requested colors and from the spec's `rgb(247, 247, 247)` and
  `rgb(33, 33, 33)`.

## Risks / Trade-offs

- [Something else turns out to paint an opaque background over the empty map area] →
  Checked: once the shell is transparent, the map area shows the grid with tile requests
  blocked. Task 1.2 re-checks it.
- [Calcite parts that relied on the shell's foreground-1 behind them now sit on the slightly
  darker background color] → Panels, the action bar and notices paint their own backgrounds.
  Task 1.2 looks at the open sidebar and map controls in both modes.
- [The grid is visible behind translucent UI, such as a themed icon bar at less than full
  opacity while no panel is open] → Expected. That bar already shows the map through it, and
  the grid only shows there where the map has no tiles.
- [The 4% and 10% lines are too faint on some displays] → They are the values the user chose.
  Adjusting them later changes only the two alpha values.

## Migration Plan

CSS only, no config change. Rolling back means removing the grid declarations and the
`calcite-shell` rule, and restoring `body`'s `background-color`.
