# Notes

This archive was rebuilt on 2026-12-04 from the change folder as it stood before the commit "Add
Local print, which prints 2D maps and 3D scenes in the browser", which implemented the
change, synced its specs and removed the folder without keeping an archived copy. It is the plan
as proposed, not as built: no `notes.md` was written during implementation, and the tasks were
never ticked, so they are left unticked here rather than marked done after the fact.

## Differences from the plan

- **Name.** The type shipped as `local-print` (`src/components/localPrint/`, element
  `<viewer-local-print>`), not `print-map` (`printMap/`, `<viewer-print-map>`).
- **Sample apps.** Only `public/apps/buffalo-river.json` has it. Task 7.1 also put it in
  `public/apps/default.json`, which was not done.
- **Specs.** The delta specs here are the proposed ones. The synced `map-printing` and
  `map-components` main specs, as of that commit, describe what was built.
