# ENG_13 — Let residents avoid and choose

Milestone: A3
Depends on: ENG_04, ENG_06, ENG_10
Priority: optional
Owner: mason
Writes: src/engine/navigation, src/pedestrians.ts, tests/eng_13.test.mjs, tasks/evidence/ENG_13
Blocked by: none

## Outcome

Add destination selection, safe local avoidance and simulation detail by distance.

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [x] Test narrow sidewalks, bench reservations, crossing traffic, stair-free alternatives and recovery from deadlocks.
- [x] Compare several crowd sizes and keep authored mission actors deterministic.
- [x] Compare against a control under the [benchmark protocol](../ENGINE_IMPROVEMENTS.md#benchmark-protocol), and conclude adopt, hold or reject.
- [x] Leave no losing trial or replaced version in the code.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `a842b0b`. [Evidence](../evidence/ENG_13/README.md). Adopted as two small repairs: people go round what stands in their path, and step aside for a player who runs at them. In 30 minutes people turn back 29 times instead of 1,711 and stand stuck for 2 s instead of 5,268. One step of the crowd costs 0.696 ms instead of 0.670. Without a player the plaza crowd gives the same numbers as before. A crowd engine, choice of destinations and less simulation far away were not added, because the measurement did not ask for them. npm test: 1446 pass, 7 skipped, 0 failed in the second run; the first failed once in the riding test that CORE_51 repairs. Still open: no room to step aside on the narrowest pavement of Jerusalén. Phones and whole frames were not measured.
