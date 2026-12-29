# SZ_25 — Count every pigeon

Milestone: A3
Depends on: SZ_24
Priority: required
Owner: claude
Writes: src/pigeons.ts, src/cities/arequipa/flock.ts, src/cities/arequipa/cleanPlaza.ts, src/cities/arequipa/opening.css, tests/sz_16.test.mjs, tests/sz_24.test.mjs, tests/sz_25.test.mjs, tasks/evidence/SZ_25
Blocked by: none

## Outcome

Rodrigo played M01 on 29 December 2026. After many hits the game said "le diste" and the count stayed. The birds of a finished flock that were in the air kept circling over the plaza. They could be hit and counted for nothing. The large number also moved only after three birds of one flock.

## Acceptance

- [x] A finished flock flies away and is gone within seconds, wherever its birds were.
- [x] The large number counts pigeons and moves with every hit that says so. A hit that does not count says why.
- [x] The marks show in the scope how many birds each flock still needs.
- [x] Play a replay with real input, with shots at flying birds too, and compare every message with the count. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Three causes are fixed: circling birds of finished flocks, a message that outlived its shot, and a number that counted flocks only. Two replays with real input agree on every shot, see [the evidence](../evidence/SZ_25/README.md). `test:changed` 159 of 159 with one skipped, smoke 2 of 2. The full suite is owed before the next push.
