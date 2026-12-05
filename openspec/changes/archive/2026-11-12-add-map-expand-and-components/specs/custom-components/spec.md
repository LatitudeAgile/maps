# Spec Delta

## MODIFIED Requirements

### Requirement: Developers can add their own component types
A developer SHALL be able to add a component type by adding its source and registering it under
a type name, without changing the component stage, validation, or the sidebar. A custom type
SHALL be configured like a built-in one, by `type`, `placement`, `options`, `panel` and
`expand`, with the same validation and placements. A type registered as accepting
`expand` SHALL be told when its expand opens and closes, as in a sidebar panel.

#### Scenario: Custom type in a corner and in a panel
- **GIVEN** the `hello-world` type is registered
- **WHEN** the config places one `hello-world` component `top-right` and another in `panel`
- **THEN** the first shows in the map's top-right corner, the second gets a sidebar icon and panel with the type's default heading and icon, and both show the map's center

#### Scenario: Custom type behind an expand button
- **GIVEN** the `hello-world` type is registered as accepting `expand`
- **WHEN** the config places a `hello-world` component `top-right` with `"expand": true`, and the user presses its button
- **THEN** the button shows the type's default icon, and the component opens next to it showing the map's center

#### Scenario: Custom type options are validated
- **WHEN** a `hello-world` component has `"options": { "greeting": 5 }`
- **THEN** validation fails with an error at `components[0].options.greeting` saying a string is expected

#### Scenario: Unregistered custom type
- **WHEN** a component entry has `"type": "my-widget"` and no such type is registered
- **THEN** validation fails with an error at `components[0].type` that lists the registered types, including `hello-world`

### Requirement: A guide explains how to write a component
A guide SHALL explain how to copy `hello-world`, rename it, register it, and add options. It SHALL
explain how to register a type as accepting `expand`, and that the open and close events come from
an expand as they do from a sidebar panel. The template SHALL use Calcite components and design
tokens only, so a copy starts within the project's UI rules.

#### Scenario: Guide matches the template
- **WHEN** a developer follows `docs/custom-components.md` to copy `hello-world` as `my-component`
- **THEN** the copy builds, passes typecheck, and shows in a sidebar panel

#### Scenario: Guide covers expand
- **WHEN** a developer follows `docs/custom-components.md` to place `my-component` in a corner expand
- **THEN** the copy opens from its button, and its open and close listeners run when the expand opens and closes
