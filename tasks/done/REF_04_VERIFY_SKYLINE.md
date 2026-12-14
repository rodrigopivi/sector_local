# REF_04 — Verify skyline

Milestone: A1
Depends on: REF_01
Priority: required
Owner: Codex
Blocked by: none

## Outcome

Compare the elevated 033.jpg with a mapped eye-level view from the southern arcade. Check all three mountains.

## Acceptance

- [x] Document camera height, heading, skyline order and supporting photo or terrain data.
- [x] Mark the intended opening frame on the plan without forcing Misti between towers.

## Evidence and handoff

2026-12-14 • [Bearing calculations, sources and annotated camera plan](../evidence/REF_04/README.md)

Ran python3 tools/terrain.py /tmp/aqp-dem.tif and python3 tools/skyline_plan.py. Compared the southern eye-level ray with the western elevated framing in 033. Approximate orientation and camera heights require visual checks in ENV_07.
