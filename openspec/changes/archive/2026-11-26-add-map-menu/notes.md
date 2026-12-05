# Notes

What differs from the design, and what was checked. Browser checks ran on the dev server at
1280x800 (390x844 for touch) with throwaway Playwright scripts outside the repo.

## Differences from the design

- **Where the menu starts.** D1 says `createMap` starts the menu. The view is created in
  `createView` (`src/map/createMap.ts`), before the components; the menu needs the final
  component list (after keyless trimming and view limits) and the normalized `mapMenu`, so
  `main.ts` starts it once the view is ready.
- **A real anchor element, not a virtual one (D4).** `calcite-dropdown` 5.2.1 opens and positions
  from a virtual `referenceElement`, but its keyboard handling listens on the reference element
  and keeps focus there (an active-descendant menu). With a virtual reference, the arrow keys and
  Enter do nothing. The menu is anchored to an invisible, zero-size, focusable element placed at
  the spot instead; focusing it gives arrow keys, Enter and Escape. Focus returns to the map
  when the menu closes.
- **Placement is chosen, not left to flipping (D4).** Calcite takes no floating-ui boundary.
  Left to its flip and shift, the menu near the bottom-right corner moved above the pointer but
  slid sideways rather than to its left. The menu measures itself and picks `bottom`/`top` and
  `start`/`end` from the room in the map less its insets, with no flip.

## Checks

### 1. SDK and Calcite behavior

- 1.1, default app (2D) and city-scene (3D), throwaway listeners on the view element:
  - right-click: `contextmenu`, then one `arcgisViewClick` with `button` 2, `pointerType`
    "mouse" and a `mapPoint`, in both;
  - right-drag that rotates (2D rotation 0 to 357.5; 3D heading 30 to 48.5, tilt 65 to 57.1):
    `contextmenu` only, no click; the same for a 6 px right-drag;
  - right-click on the 3D sky (tilt 85): a click with `button` 2 and no `mapPoint`;
  - 390x844 touch emulation: a long press gives one `arcgisViewHold` with `pointerType` "touch"
    and a `mapPoint`; a one-finger pan then a still hold gives nothing; a tap gives a left click.
  So D2 holds as designed: the click is the trigger, `contextmenu` is only cancelled, and the
  movement-threshold fallback isn't needed.
- 1.2, `calcite-dropdown` with one group and two items:
  - opens with `open = true` and only a `referenceElement`, no trigger, at the point (items from
    x 700, below the group title);
  - near the bottom-right corner it moved above the point but shifted sideways; an explicit
    `top-end` placement put it above and to the left of the point;
  - Escape closes it (one `calciteDropdownClose`), a click outside closes it, picking an item
    closes it and fires the item's select event;
  - dark mode: the menu uses Calcite's dark colors (white text on the dark foreground);
  - no `boundary` property;
  - keyboard: see the anchor element above. With a real anchor, ArrowDown then Enter picked the
    second item.
  The scratch module was deleted; `npm run check` passes.
- **Turned off, and the browser's menu.** The spec said that with `"mapMenu": false` the
  browser's context menu appears on right-click. It can't: the SDK cancels `contextmenu` on its
  own canvas (a synthetic `contextmenu` on the canvas, in an app with the menu off, came back
  `defaultPrevented`), so the map never showed the browser's menu. The user chose to amend the
  spec: with `false`, no map menu opens and a right-click does what it did before. The proposal's
  Users line and design D2 and the migration plan say so too.
- **Corner components keep the browser's menu.** `contextmenu` is cancelled only over the map's
  surface: an event whose path has a light-DOM descendant of the map element (a component in a
  corner, or the menu itself) is left alone, so pasting into a corner component's text box still
  works. The keyboard shortcut is ignored there too.

### 2. The `mapMenu` setting

- `validateConfig` run in the browser on each case:
  - "Not https" (What's here?): `mapMenu[0].url: Expected an absolute https URL of a GeocodeServer.`
  - "Unknown format": `mapMenu[0].format: Expected one of: dd, ddm, dms, mgrs, usng, utm.`
  - "No label": `mapMenu[1].label: A label is required: the text the menu shows.`
  - "Not https" (link items): `mapMenu[0].url: Expected an absolute https URL, with {lat} and
    {lon} where the spot goes.`
  - "Built-in item as a string or an object": both normalize to `{ kind: "center-here" }`.
  - "Typo": one warning, `mapMenu[0]: "copy-cordinates" is not a built-in item, a component in
    this config or a link item; it is skipped.`, and only Center here is kept; the scratch app
    logged that one warning.
  - "Duplicate": `mapMenu[1]: "center-here" is listed twice.`
  - "Empty list" and `true`: `mapMenu: Expected false or a non-empty list of menu entries.`
  - A link item reusing a component's id: an error at its `id`. An unknown key on a link item: a
    warning, and the key is dropped.
  - Absent: the three built-ins, then each component id in order.
- "Map menu setting": a scratch app with `"mapMenu": false` started with no config warning.
- A scratch app with two bad entries showed both errors on the config error screen.

### 3. The menu shell

With temporary items standing in for the built-ins:
- "Right-click in 2D": the menu opened with its top left at the pointer (700, 400), and the
  `contextmenu` reaching the window was cancelled.
- "Right-click again": one open menu, at the new point (900, 250).
- "Click elsewhere": the menu closed and nothing ran.
- Picking the second item ran it for the clicked spot.
- Keyboard: with focus on the map, Shift+F10 opened the menu at the padded center (667, 400, right
  of the 469 px sidebar), ArrowDown and Enter ran the second item for 39.828127, -98.579404, and
  focus went back to the map. "Escape returns to the map": Escape closed it with focus on the map.
  The ContextMenu key opened it too.
- "Near the bottom-right corner": at (1220, 760) it opened above and to the left (`top-end`),
  inside the map.
- The map moving (a `goTo`) closed it.
- A right-click on the zoom button (a corner component) left the browser's menu alone.
- "Turned off": no menu (see above).
- "Dark mode": white item text on Calcite's dark colors.
- city-scene (3D): a right-click opened it; "Rotate a scene with the right button" opened nothing;
  "Right-click the sky" (tilt 85) opened nothing.
- 390x844 touch, sidebar bar 50 px at the bottom: "Long press on a phone" opened it at the spot;
  the menu, wider than the room on either side, sat against the left edge, fully on screen. A
  long press just above the bar at (300, 770) opened it above and to the left, clear of the bar.
  A one-finger pan then a still hold opened nothing.
- **Success notices close themselves on a timer.** `calcite-notice` 5.2.1 has no `autoClose`
  (that's `calcite-alert`), so a `success` notice removes itself after 10 seconds, the length of
  an alert's medium auto-close, and can be closed by hand before that.
- **Center here in 3D moves the camera.** `goTo({ target })` keeps a scene's tilt and heading,
  but reframes the spot at another distance: in city-scene the scale went from 1:12,814 to
  1:10,791. The camera is moved by the offset from the view's center to the spot instead
  (D7's fallback), keeping its height, tilt and heading.
- **"Nothing found" can't happen with the World Geocoding Service.** It names a place everywhere:
  the Pacific ("Pacific Ocean"), the South Pole ("East Antarctica"). The scenario now gives a
  geocoding service with nothing near the spot; the behavior is unchanged.

### 4. Built-in items

- 4.1 Copy coordinates, with clipboard permission granted:
  - "Copy in decimal degrees": default app at its start, Shift+F10, ArrowDown, Enter: the
    clipboard held `39.828127, -98.579404`, and a success notice "Coordinates copied" showed it.
  - "MGRS": `14S NK 35991 08765`. "Degrees, minutes and seconds": `39 49 41.3N 098 34 45.9W`.
  - "Clipboard refused" (the page's `writeText` made to reject): a warning notice "The
    coordinates couldn't be copied" showing `39.828127, -98.579404`.
  - The success notice's close button removed it.
  - Network: for decimal degrees nothing is fetched; for MGRS only the formatter's module
    (`coordinateFormatter`, `Point`). In SDK 5.2 it brings no separate WebAssembly file.
- 4.2 Center here: "Center in 2D" from (1180, 150) moved the center to that spot exactly
  (-76.03546, 47.7417) at the same scale. city-scene: tilt 65 and heading 30 unchanged, the spot
  within about 16 m of the new center, the scale 1:12,814 to 1:12,348 (the ground there is at
  another height).
- 4.3 What's here?:
  - "Address found": Redlands, a popup titled "209-229 E Citrus Ave" with "209-229 E Citrus Ave,
    Redlands, CA, 92373, USA", from `geocode.arcgis.com` with no `token`.
  - "Nothing found": with the geocoder's no-match reply (HTTP 400 "Unable to find address for
    the specified location."), a popup "No address found" and no error notice.
  - "Service fails" (geocoder host blocked): a danger notice "The address couldn't be found"; the
    menu opened again afterwards.
  - "Own geocoder": the request went to `gis.example.com/.../Locator/GeocodeServer/reverseGeocode`
    with no `token` (that host doesn't exist, so the failure notice followed).
  - "Works without a key" (a dev server with the key blanked, port 4173): Directions left out,
    the menu held the three built-ins, and What's here? found the Redlands address.
  - "Right-click in 3D": city-scene, "50 Rizal St, San Francisco, CA, 94107, USA".
  - Phone, 390x844: the popup opened undocked; docked, it sat at the top, clear of the bar.
  - "Right-click in 2D" now lists What's here?, Copy coordinates and Center here, in that
    order. The temporary items are gone.
- **The `"viewer"` alias was a second copy of the API in dev.** `vite.config.ts` pointed the
  alias at an absolute path from `import.meta.url`. On this machine that has a lowercase drive
  (`d:`), which differs from the root's, so Vite served it as
  `/@fs/d:/git/maps/src/components/api.ts`: extensions got their own copy of `api.ts` and
  everything it imports. The API was stateless until now, so nothing showed; the map menu's
  registry is not, and an extension's items never reached the menu. With the user's agreement
  the alias is now root-relative (`/src/components/api.ts`), the same module as the viewer's own
  imports. Nothing is served from `/@fs/` any more.

### 5. Link items

- "Street View" (scratch app with Copy coordinates, a Street View link item, Center here, centered
  on 39.828127, -98.579404): Shift+F10, ArrowDown, Enter opened a new tab at exactly
  `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=39.828127,-98.579404`, with
  `window.opener` null. "Chosen order": one unlabeled group, Copy coordinates, Street View, Center
  here, with the `launch` icon on the link.

### 6. Extension items, the viewer API and hello-world

- 6.1, a scratch extension (deleted afterward) with four items: "Throw an error" (throws),
  "Reject later" (rejects), "Never listed" (`appliesTo` false) and "Bad appliesTo" (`appliesTo`
  throws). The menu showed a "Thrower" group with the first two; the bad `appliesTo` was logged.
  "Item throws": picking either closed the menu and showed a notice "\"Throw an error\" didn't
  work" (and "Reject later"); the next right-click opened the menu as usual. "API version
  unchanged": buffalo-river and tracks loaded, nothing skipped, their panels present.
- 6.2 hello-world, in 2D (panel heading "Hi team" from config) and 3D (the type's "Hello"):
  "Extension item" and "Map menu item from an extension": the group was headed "Hi team" and
  "Hello", holding Say hello here. "Says hello from the map menu": with the panel closed, picking
  it opened the panel and showed "Hello, world from 39.69, -104.67", the spot right-clicked.
  "Element removed": after removing the element from the console, the menu had only the
  built-ins and nothing was logged. "Uses only the viewer API": its imports are `"viewer"`,
  `@arcgis/core`, `@esri/calcite-components` and its own files.
- 6.3 The guide, `docs/components/guides/map-menu.md`, linked from `docs/components/README.md`
  and hello-world's README. Followed on a copy of hello-world (deleted afterward): its "Report a
  problem here" item appeared, the item with `appliesTo` returning false didn't, and with the
  guide's `"mapMenu": ["reports", "copy-coordinates"]` the menu showed that group, then Copy
  coordinates, and nothing else ("Map menu guide").

### 7. Directions items

- `arcgis-directions` lists stops set on `layer.stops` from code and marks them on the map, but
  doesn't solve: no solve request, "Your route will appear here." Rather than D8's
  `layer.solve()`/`layer.update()`, the items call the component's own `getDirections()`, which
  solves and shows the directions in the panel (checked: the route drawn, "23 min (7.62 mi)").
- Default app with the key, Denver at 1:100,000:
  - "No route yet": a "Directions" group with Directions from here and Directions to here only.
  - "From here, then to here": the panel opened; stops "39.76639, -104.97867" and "39.68718,
    -104.92975"; solved, 11.83 mi.
  - "Default groups with Directions": with the route, the group has all three items.
  - "Replace the start": solved again from the new start, 6.21 mi.
  - "Add a stop": the stop went before the last; solved through it, 8.95 mi.
- "Chosen order", `["copy-coordinates", "directions"]`: Copy coordinates, then the Directions
  group, nothing else.
- Without a key (dev server on 4173 with the key blanked): "Built without a key", no Directions
  group; "Left-out component", a `mapMenu` listing `directions` showed Copy coordinates and logged
  no warning.
- Icons, by eye: `beginning`, `end` and `add-in-new` read as start, end and add; all present in
  Calcite's icon set. No change from D8.
- **"Default groups with Directions" scenario.** It listed Add stop here on a fresh app, which "Add
  stop here appears only on a route" rules out. The scenario now starts from a route.
- **A tap on the map closes the menu.** On touch, tapping the map outside the menu didn't close it:
  the view handles the touch, so the browser makes no DOM `click`, which is what Calcite's
  close-on-click-outside listens for (a mouse click outside does close it). The next long press
  then landed on the old menu and picked an item. The menu now also closes on any view click
  that isn't the right button.

### 8. Drawing tools keep their right-click

- Default app, Sketch: with a polygon being drawn (two points placed), a right-click opened no
  menu; after double-clicking to finish, it opened. Drawing a line: no menu; after cancelling,
  it opened.
- survey-tools (2D, Measure in a panel): while measuring a distance the hold is set and a
  right-click is the tool's (it even became the line's next point); once the state is
  "measured", the hold is released and the menu opens (about a second after the right-click).
- half-dome (3D, Measure in a corner expand): no menu while measuring; once measured, it opened.

### 9. Sample apps

- field-notes: the menu showed What's here?, Copy coordinates, Center here and Street View (its
  components add no items), with no config warning. Street View opened the panorama for the
  right-clicked spot (`viewpoint=39.740000,-104.978585`).
- Buffalo River: left clicks on Steel Creek and Kyles Landing made the trip (put-in Steel Creek,
  take-out Kyles Landing, 8.04 miles, 3 hr 13 min). With the Layers panel open, a right-click on
  Steel Creek opened the map menu beside it; the trip text was unchanged and Layers stayed open.

### 10. User docs and changelog

- `docs/configuration.md`: `mapMenu` in the settings table and a "Map menu" section. Its example,
  with a `directions` component, loaded with no warning and gave the built-ins, Street View, then
  the Directions group; `false` validated with no error or warning.
- `CHANGELOG.md`: the map menu under Added; the `"viewer"` alias and Buffalo River's right-click
  under Fixed.

### 11. Integration checks

- `npm run check` and `npm run build` pass. In the build, hello-world's chunk imports the viewer
  API from the entry chunk: one registry.
- `npm run preview`, each catalog app (default, field-notes, web-map, city-scene,
  redlands-parks, survey-tools, half-dome, buffalo-river): no config warning or console error,
  and the menu opened in each (with a Directions group in default and web-map, Street View in
  field-notes). default (2D): Copy coordinates gave "34.053822, -117.177500", What's here? "248
  Myrtle St". city-scene (3D): "37.781989, -122.394810", "Blue Clover Devices".
- 390x844 touch, light and dark, bar at 794: a long press near each edge (four corners, top,
  bottom, left, right) opened the menu fully on screen and above the bar; tapping Copy
  coordinates copied; three one-finger pans opened nothing. (This found the tap-to-close fix
  above.)
- Keyboard, default app (built): two Tabs reached the map; the ContextMenu key opened the menu
  and Escape closed it with focus on the map. "Open and pick from the keyboard": Shift+F10,
  ArrowDown, Enter copied "39.828127, -98.579404", the map's center. What's here? and Center here
  from the keyboard ran; focus was on the map after each.
