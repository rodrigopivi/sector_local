# GEN_31 — Bind measured pilot placement

Milestone: A3
Depends on: GEN_02, GEN_03
Priority: required
Owner: codex
Writes: content/fixtures/gen31, tests/gen_31.test.mjs, tasks/evidence/GEN_31
Blocked by: none

## Outcome

Apply the measured street-facing placement to a new Mercaderes content revision. Preserve the frozen GEN_01 and GEN_02 controls.

## Acceptance

- [x] Compile the corrected pack, resolve it against real ground and compare all five anchors to the accepted proposal. Apply bike yaw once.
- [x] Check the bike footprint clears the pedestrian strip, preserve the original controls and run the combined fixture tests and board checks.

## Evidence and handoff

2026-12-21 • 1eb3a5b • [Placement verification](../evidence/GEN_31/README.md). All five anchors matched, four bike corners clear, 99/99 combined tests passed. Use revision 2 in GEN_04, GEN_06–09 and GEN_12.
