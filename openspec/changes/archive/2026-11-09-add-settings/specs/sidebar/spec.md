# Spec Delta

## MODIFIED Requirements

### Requirement: The sidebar lists panel components
When at least one component is placed in `panel`, the viewer SHALL show a sidebar with one icon
per panel component, in config order. Each icon SHALL show the entry's
`panel.icon` and be labelled with its `panel.heading`, or the component type's defaults when
those are absent. With no panel components, the sidebar SHALL hold only the Apps and settings
button (or the Settings button), and SHALL NOT be shown when that button isn't.

#### Scenario: Two panel components
- **WHEN** the config has a `legend` component and then a `home` component, both placed in `panel`, and the `legend` entry sets `"panel": { "heading": "Map key", "icon": "list" }`
- **THEN** the sidebar shows two icons in that order: the first labelled "Map key" with the `list` icon, the second labelled "Home" with the `home` icon

#### Scenario: No panel components
- **WHEN** every configured component is placed in a map corner, the deployment has no `apps/index.json`, and the config sets `"settingsVisible": false` in `app`
- **THEN** no sidebar is shown, and the map and its controls are laid out as before

#### Scenario: Only the Settings button
- **GIVEN** the deployment has no `apps/index.json`
- **WHEN** every component in the opened config is placed in a map corner
- **THEN** the sidebar shows the Settings button alone, and the title box, corner components and the map's center are clear of it from the first paint

#### Scenario: Only the Apps button
- **GIVEN** the catalog lists `viewer` and `parks`
- **WHEN** every component in the opened config is placed in a map corner
- **THEN** the sidebar shows the "Apps and settings" button alone, and the title box, corner components and the map's center are clear of it from the first paint
