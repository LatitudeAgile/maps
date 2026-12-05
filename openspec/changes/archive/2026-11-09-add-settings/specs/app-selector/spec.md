# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: The Apps button is shown when there are other apps`
- TO: `### Requirement: The Apps and settings button is shown in every app`

- FROM: `### Requirement: An app can hide the Apps button`
- TO: `### Requirement: An app can hide the apps list or the settings`

## MODIFIED Requirements

### Requirement: The Apps and settings button is shown in every app
The sidebar's icon bar SHALL show one button after every panel component's icon: at the bottom
of the bar on wide screens and at the left end of the phone bottom bar. When the apps list is
shown, the button SHALL have the `apps` icon and be labelled "Apps and settings", or "Apps" when
settings are hidden. When only settings are shown, it SHALL have the `gear` icon and be labelled
"Settings". The button SHALL be in place from the first paint of the bar.

#### Scenario: Apps button on a wide screen
- **GIVEN** the catalog lists `default` and `parks`, and the `default` app has three panel components
- **WHEN** the page is opened at 1280×800
- **THEN** the icon bar shows the three panel icons, then a button with the `apps` icon labelled "Apps and settings" at the bottom of the bar

#### Scenario: Apps button on a phone
- **WHEN** the same page is opened at 375×667
- **THEN** the "Apps and settings" button is at the left end of the bottom bar, and the first panel icon is still rightmost

#### Scenario: Only the current app listed
- **WHEN** the catalog is `{ "apps": ["default"] }` and the `default` app is opened
- **THEN** the button has the `gear` icon and is labelled "Settings"

#### Scenario: No catalog
- **WHEN** the deployment has no `apps/index.json`
- **THEN** the button has the `gear` icon and is labelled "Settings"

#### Scenario: Current app not in the catalog
- **WHEN** the catalog lists `default` and `parks`, and the page is opened with `?app=kiosk`
- **THEN** the "Apps and settings" button is shown, and the panel lists default and parks, neither marked current

### Requirement: A missing or unreadable catalog changes nothing else
When `apps/index.json` returns HTTP 404, the viewer SHALL show no apps list and log nothing.
When the catalog can't be fetched for another reason, isn't valid JSON, or has no `apps` list,
the viewer SHALL show no apps list and log one console warning that names the catalog URL and
the reason. In every case the viewer SHALL start as it does without a catalog, with the
Settings button when settings are shown.

#### Scenario: No catalog
- **WHEN** the deployment has no `apps/index.json`
- **THEN** the viewer starts normally with the Settings button, no apps list, and no console warning about the catalog

#### Scenario: Malformed catalog
- **WHEN** `apps/index.json` contains a trailing comma
- **THEN** the viewer starts normally with the Settings button and no apps list, and the console shows one warning naming the catalog URL and saying it is not valid JSON

### Requirement: An app can hide the apps list or the settings
`app.selectorVisible` and `app.settingsVisible` SHALL each be `true` or `false`, and SHALL
default to `true`. `app.selectorVisible: false` SHALL hide the apps list in that app.
`app.settingsVisible: false` SHALL hide the Settings section. With neither the apps list nor the
Settings section shown, the viewer SHALL show no button. Any other value SHALL fail validation
with an error at the setting's path.

#### Scenario: Button hidden
- **GIVEN** the catalog lists `default` and `parks`
- **WHEN** the `parks` config sets `"selectorVisible": false` in `app` and is opened
- **THEN** the button has the `gear` icon, is labelled "Settings", and its panel has no apps list

#### Scenario: Settings hidden
- **GIVEN** the catalog lists `default` and `parks`
- **WHEN** the `parks` config sets `"settingsVisible": false` in `app` and is opened
- **THEN** the button has the `apps` icon, is labelled "Apps", and its panel has the apps list and no Settings section

#### Scenario: Both hidden
- **WHEN** a config sets `"selectorVisible": false` and `"settingsVisible": false` in `app`
- **THEN** no button is shown after the panel icons

#### Scenario: Settings hidden with no other apps
- **GIVEN** the deployment has no `apps/index.json`
- **WHEN** the config sets `"settingsVisible": false` in `app`
- **THEN** no button is shown after the panel icons

#### Scenario: Wrong type
- **WHEN** the config has `"app": { "selectorVisible": "no" }`
- **THEN** validation fails with an error at `app.selectorVisible` saying it must be `true` or `false`

#### Scenario: Wrong type for settings
- **WHEN** the config has `"app": { "settingsVisible": 0 }`
- **THEN** validation fails with an error at `app.settingsVisible` saying it must be `true` or `false`

### Requirement: The Apps panel behaves like a sidebar panel
Activating the button SHALL open a panel headed with the button's label. It SHALL open, switch,
close and collapse as panel components' panels do: by its button, its close button, Escape, or
another panel's icon. The button SHALL be part of the icon bar's single Tab stop and arrow-key
order, SHALL have its label as its accessible name, and SHALL expose whether its panel is open.

#### Scenario: Open and switch
- **GIVEN** the "Apps and settings" button is shown
- **WHEN** the user activates it, then activates the Legend icon
- **THEN** a panel headed "Apps and settings" opens, then the Legend panel replaces it

#### Scenario: Escape
- **GIVEN** the Apps and settings panel is open
- **WHEN** the user presses Escape
- **THEN** the sidebar collapses and focus is on the "Apps and settings" button

#### Scenario: Keyboard
- **GIVEN** the icon bar is focused on a wide screen
- **WHEN** the user presses the Down arrow until the last icon is focused
- **THEN** focus reaches the button, a screen reader announces "Apps and settings" and that it is collapsed, and Enter opens its panel

#### Scenario: Settings only
- **GIVEN** the Settings button is shown
- **WHEN** the user activates it
- **THEN** a panel headed "Settings" opens with the Settings section and no apps list

### Requirement: The Apps panel works when the map fails
The button and its panel SHALL work when the map can't be created or layers or components fail,
so the user can still switch to another app and change settings.

#### Scenario: Map fails
- **GIVEN** the catalog lists `default` and `parks`, and the `default` app's map can't be created
- **WHEN** the user opens the Apps and settings panel
- **THEN** the panel lists both apps, opening parks loads the parks map, and choosing Dark in the Settings section turns the page dark

## ADDED Requirements

### Requirement: The Settings section offers an Appearance choice
The Settings section SHALL come after the apps list, when there is one, and SHALL have an
Appearance control with three choices: System, Light and Dark. The selected choice SHALL be the
user's stored choice, or the app's `app.mode` when none is stored. The control SHALL be
operable by keyboard and SHALL have "Appearance" as its accessible name.

#### Scenario: Nothing stored
- **GIVEN** no choice is stored and the config has no `app.mode`
- **WHEN** the user opens the Settings panel
- **THEN** the Appearance control shows System selected

#### Scenario: App default shown
- **GIVEN** no choice is stored and the config has `app.mode` `"dark"`
- **WHEN** the user opens the Settings panel
- **THEN** the Appearance control shows Dark selected

#### Scenario: Keyboard
- **GIVEN** the Settings panel is open and the Appearance control is focused with System selected
- **WHEN** the user presses the Right arrow
- **THEN** Light is selected, and the viewer is shown in light mode

### Requirement: Choosing an appearance applies it at once
Selecting a choice in the Appearance control SHALL show the viewer in that mode at once, without
a reload, with the panel staying open. Selecting System SHALL follow the system's mode, live.

#### Scenario: Dark
- **GIVEN** the system is set to light mode and the Settings panel is open
- **WHEN** the user selects Dark
- **THEN** the page background turns `rgb(33, 33, 33)` and the open panel is drawn in Calcite's dark colors, with the panel still open

#### Scenario: System
- **GIVEN** the user has selected Light, and the system is set to dark mode
- **WHEN** the user selects System
- **THEN** the viewer is shown in dark mode, and switches to light when the system does

### Requirement: The user can return to each app's default
Once a choice is stored, the Settings section SHALL show a "Use each app's default" link. It
SHALL forget the stored choice, show the viewer in the app's `app.mode` (or the system's mode
when `app.mode` is `"auto"` or absent), and update the Appearance control to match. With no
choice stored, the link SHALL NOT be shown.

#### Scenario: Reset
- **GIVEN** the config has `app.mode` `"dark"`, and the user has selected Light
- **WHEN** the user activates "Use each app's default"
- **THEN** the viewer is shown in dark mode, the control shows Dark, and the link is no longer shown

#### Scenario: Reset applies to every app
- **GIVEN** the user selected Dark in one app, then reset it in another
- **WHEN** the user opens the first app again
- **THEN** it is shown in its own `app.mode`, or the system's mode when it has none

### Requirement: Settings work without browser storage
When the browser doesn't allow the viewer to store data, the Appearance control SHALL still
change the mode for the current page, and the viewer SHALL show no notice about it. The choice
SHALL NOT be remembered after a reload.

#### Scenario: Storage blocked
- **GIVEN** site data is blocked for the viewer's origin
- **WHEN** the user selects Dark, then reloads the page
- **THEN** the viewer turns dark at once, no notice is shown, and after the reload it is shown in the app's default mode

### Requirement: The filter box narrows only the apps list
When the apps list has a filter box, typing in it SHALL narrow only the app rows. The Settings
section SHALL stay shown whatever the filter matches.

#### Scenario: Filter with settings
- **GIVEN** the catalog lists 8 apps
- **WHEN** the user types "zzz" in the filter box
- **THEN** the apps list says no app matches, and the Settings section with its Appearance control is still shown
