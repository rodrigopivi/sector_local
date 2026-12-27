# DCC_30 — Fix Cathedral flicker

Milestone: A3
Depends on: DCC_29
Priority: optional
Owner: codex
Writes: assets-source/blender/architecture/nave/nave.py, assets-source/blender/architecture/nave/furniture.py, src/cathedralModel/nave.json, tests/dcc_30.test.mjs, tasks/evidence/DCC_30
Blocked by: none

## Outcome

Remove the overlapping faces in the side chapels and on both sides of the altar arch.

## Acceptance

- [x] Rebuild the Blender export, verify single visible surfaces at the reported sites and compare both renderers.
- [x] Check the build, changed tests and smoke.

## Evidence and handoff

26 December 2026 • [Evidence](../evidence/DCC_30/README.md) • Merged 047fd1b4. Two Blender exports matched and 41 surface checks passed. On main, 226 affected tests passed with one skip, both browser smoke checks passed, and the full suite passed with 1,431 passes and seven skips.
