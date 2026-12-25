# ENG_04 — Try Recast navigation on one route

Milestone: A3
Depends on: ENG_02, ENG_03
Priority: optional
Owner: smith
Writes: src/engine/navigation, tools/engine/navigation, package.json, package-lock.json, tests/eng_04.test.mjs, tasks/evidence/ENG_04
Blocked by: none

## Outcome

Trial Recast and Detour on one route with locally baked walkable surfaces.

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [x] Compare with authored routes.
- [x] Check avoidance, replanning, steps, crossings, slope limits, a blocked entrance, unreachable destinations and final bench alignment.
- [x] Compare against a control under the [benchmark protocol](../ENGINE_IMPROVEMENTS.md#benchmark-protocol), and conclude adopt, hold or reject.
- [x] Leave no losing trial or replaced version in the code.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, measured at `007a642`. **Held.** [Numbers and reasons](../evidence/ENG_04/README.md). A plain search in TypeScript found the same routes, and nothing in the game needs a free crowd yet. Look again if ENG_13 shows the need. [GEN_56](../done/GEN_56_LET_THE_ROUTE_SEARCH_CLIMB_STEPS.md) improves our own search. No game code changed, so there is no test file. npm test: 1388 pass, 7 skipped, one failed because Chrome did not start in 180 s; that test passed 4 of 4 alone. Phones were not measured.
