# UI_05 — Calm the round map

Milestone: A3
Depends on: UI_04
Priority: required
Owner: claude
Writes: src/cities/arequipa/minimap.css, src/cities/arequipa/minimap.png, src/style.css, tools/minimap.mjs, tests/ui_04.test.mjs, tasks/evidence/UI_04
Blocked by: none

## Outcome

Rodrigo tried the map on 29 December 2026. They want fewer colors, a map that is a bit transparent, and the map in the top right corner with the pause button somewhere else.

## Acceptance

- [x] The map is in the top right corner on a computer and on a phone. The pause button is beside it, and nothing overlaps.
- [x] The city has one tone over a transparent ground. Yellow is only for the mission.
- [x] The arrow and the streets stay readable over a bright sky, a white wall and at night. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Looked at by day, against white walls and at night on WebGPU, and at the size of a phone on WebGL 2. Nothing overlaps. [Evidence](../evidence/UI_04/README.md).

Changed tests: 142 passed, 1 skipped. Smoke test passed. The full suite is owed before the next push. A real phone was not used.
