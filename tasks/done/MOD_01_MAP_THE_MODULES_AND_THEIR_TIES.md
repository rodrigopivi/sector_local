# MOD_01 — Map the modules and their ties

Milestone: A3
Depends on: none
Priority: optional
Owner: mapper
Writes: tools/modules, tests/mod_01.test.mjs, tasks/evidence/MOD_01
Blocked by: none

## Outcome

Map imports, runtime globals, content reads, generated assets, test fixtures, licenses and active reservations.

Part of the [modularization roadmap](../MODULARIZATION.md).

## Acceptance

- [x] Identify cycles and one low-risk extraction.
- [x] Record baseline build bytes, startup and representative scene costs.
- [x] Run npm test.

## Evidence and handoff

24 December 2026. [Map](../evidence/MOD_01/README.md) and [first dead code list](../evidence/MOD_01/dead-code.md). `node tools/modules/map.mjs` makes the map again in about 2 seconds.

- No circles at load time. First extraction: `src/generative/identity.ts`.
- The 7 new tests pass. The full suite ran on the same game code for CORE_43.
- Start-up and scene figures are first ones, from one run. ENG_01 replaces them. Next: MOD_02 and MOD_19.
