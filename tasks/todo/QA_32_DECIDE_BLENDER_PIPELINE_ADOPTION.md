# QA_32 — Decide Blender pipeline adoption

Milestone: A3
Depends on: DCC_08
Priority: optional
Owner: unassigned
Writes: tasks/evidence/QA_32
Blocked by: none

## Outcome

Independently decide which offline workflows and portal quality tiers qualify for use. Preserve the procedural fallback.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [ ] Rebuild from documented sources, audit rights and hashes, and verify the normal build works without Blender. Reject unexpected dependencies, startup downloads or changed game state.
- [ ] Review the full comparison matrix, route, device results and teardown against the stated gates. Record improvements and regressions against the photographs and the procedural control.
- [ ] Record pass, hold or reject per tier. Rehearse rollback. On hold or rejection, keep downstream adoption blocked and identify the smallest corrective study. List every untested feature explicitly.

## Evidence and handoff

Pending. Record revision, exact inputs, permissions, commands, results, limits and next consumer in `tasks/evidence/QA_32/README.md`. Run focused, scope and board checks. Run npm test for runtime changes and include matched evidence for visible changes.
