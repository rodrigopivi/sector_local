# QA_32 — Decide Blender pipeline adoption

Milestone: A3
Depends on: DCC_08
Priority: optional
Owner: iris
Writes: tasks/evidence/QA_32
Blocked by: none

## Outcome

Independently decide which offline workflows and portal quality tiers qualify for use. Preserve the procedural fallback.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [x] Rebuild from documented sources, audit rights and hashes, and verify the normal build works without Blender. Reject unexpected dependencies, startup downloads or changed game state.
- [x] Review the full comparison matrix, route, device results and teardown against the stated gates. Record improvements and regressions against the photographs and the procedural control.
- [x] Record pass, hold or reject per tier. Rehearse rollback. On hold or rejection, keep downstream adoption blocked and identify the smallest corrective study. List every untested feature explicitly.

## Evidence and handoff

2026-12-22 • bc136f0. [Evidence](../evidence/QA_32/README.md). Pass for the recipe, export, packaging and loading of untextured building parts. Hold for both levels of the San Francisco portal: photographs show plain coursed brick without the carved flowers and keystone. Textures, characters and vehicles are not decided. Two identical rebuilds, 80 pairs, 80 rollbacks and 10 walks verified, no measurable cost. No physical device was used. The owner accepted this and wants further model work after other priorities, so DCC_06, DCC_11 and DCC_12 stay blocked for now. The smallest corrective study is a brick version of portal.py.
