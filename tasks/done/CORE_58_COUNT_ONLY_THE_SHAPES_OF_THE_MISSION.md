# CORE_58 — Count only the shapes of the mission

Milestone: A3
Depends on: ENG_10, CORE_57
Priority: optional
Owner: codex
Writes: tests/eng_10.test.mjs, tasks/evidence/ENG_10/mounts.mjs, tasks/evidence/CORE_58
Blocked by: none

## Outcome

The test that missions leave nothing behind fails now and then with one shape too many. It probably counts a passer-by of the crowd who is drawn for the first time during the count. See the evidence of CORE_57.

## Acceptance

- [x] A failing run shows which shape is the extra one.
- [x] The test waits for the game's own shapes, or leaves them out, and still finds a mission that keeps one.
- [x] 20 repeats on a busy computer pass.

## Evidence and handoff

2026-12-26 • [Evidence](../evidence/CORE_58/README.md) • 8e12ac1b • A controlled late draw of crowd[7] reproduced the old +1. The new count excluded it and caught a retained patrol mesh (+1) and its release (−1). Historical cause unknown. 20/20 busy WebGL 2 runs passed. Full suite 1,399 passed, 7 skipped.
