# CORE_33 — Bring the new places into the ordinary game

Milestone: A3
Depends on: ENV_61, ENV_69, GEO_11, ART_30
Priority: optional
Owner: iris
Writes: README.md, src/places.ts, tests/core_33.test.mjs, tests/debug.test.mjs, tasks/evidence/CORE_33
Blocked by: none

## Outcome

Rodrigo asked on 22 December 2026 to bring this work together in the ordinary game. Jerusalén (ENV_69), the café (ENV_61) and the generated northern houses (GEO_08, GEO_11) become the default. Each keeps an off switch for comparison.

The Blender portal of San Francisco stays out: QA_32 held it because the photographs show plain brick. `?sectors` and `?camera=lab` are separate decisions.

## Acceptance

- [x] With no switch the game shows all three, on both renderers. Each can be turned off, and turning all off gives the previous map exactly.
- [x] Tests describe the shipped map, not only the old one. Check the story, the tour, saves, traffic, residents and rain on the combined map.
- [x] Compare frame cost, memory and start time with the previous build, with phone settings too. Walk the full circuit once. Run npm test.

## Evidence and handoff

23 December 2026. [Report](../evidence/CORE_33/README.md). Jerusalén, the café, the northern houses, the shop and the street conversations are in the ordinary game. Each place has an off switch. 1,064 tests passed, 7 skipped, 0 failed. On a laptop every measured view stays under 16.7 ms a frame, with 26 MB more geometry in memory. Not checked on a phone.

Next: Rodrigo judges the whole game, then a run on his phone, where the added memory matters most.
