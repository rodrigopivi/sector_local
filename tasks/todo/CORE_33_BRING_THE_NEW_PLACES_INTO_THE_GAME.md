# CORE_33 — Bring the new places into the ordinary game

Milestone: A3
Depends on: ENV_61, ENV_69, GEO_11, ART_30
Priority: required
Owner: unassigned
Writes: src/plaza.ts, src/places.ts, src/jerusalen/mode.ts, src/northPilot, src/walk.ts, README.md, tests/core_33.test.mjs, tasks/evidence/CORE_33
Blocked by: none

## Outcome

Rodrigo asked on 22 December 2026 to bring this work together in the ordinary game. Jerusalén (ENV_69), the café (ENV_61) and the generated northern houses (GEO_08, GEO_11) become the default. Each keeps an off switch for comparison.

The Blender portal of San Francisco stays out: QA_32 held it because the photographs show plain brick. `?sectors` and `?camera=lab` are separate decisions.

## Acceptance

- [ ] With no switch the game shows all three, on both renderers. Each can be turned off, and turning all off gives the previous map exactly.
- [ ] Tests describe the shipped map, not only the old one. Check the story, the tour, saves, traffic, residents and rain on the combined map.
- [ ] Compare frame cost, memory and start time with the previous build, with phone settings too. Walk the full circuit once. Run npm test.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/CORE_33/README.md`.
