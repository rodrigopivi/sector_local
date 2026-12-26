# MOD_23 — Last names and leftovers after the clean-up

Milestone: A3
Depends on: MOD_22
Priority: optional
Owner: mason
Writes: src/houseParts.ts, src/generative/motion/actions/resident.ts, src/generative/motion/seating/resident.ts, tasks/evidence/GEN_43/walks.mjs, tasks/evidence/GEN_44/scene.mjs, src/marina/plan.ts, src/sanFrancisco/route.ts, src/residents, src/cities/arequipa, src/engine/adapters/shapes.ts, tests, tasks/evidence/DCC_26/repin.mjs, tasks/evidence/MOD_23
Blocked by: none

## Outcome

[MOD_22](../evidence/MOD_22/README.md) lists functions that only tests use, and a file with a misleading name: every resident of the game comes from `src/residents/pilot.ts`.

## Acceptance

- [x] `copyAt`, `gradients`, `districtPaths`, `routePreview` and `showShapes` are gone or have a reason to stay. A test that only tests them goes too.
- [x] `src/cities/arequipa/pursuit.ts` stays for SZ_07.
- [x] `src/residents/pilot.ts` has a name that says what it does. Helpers that tests import from `tasks/evidence` still work.
- [x] `DCC_26/repin.mjs` works on the game of today.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `f13b0fc3`: npm test 1385 pass, 7 skipped, 0 failed. [Evidence](../evidence/MOD_23/README.md). `src/residents/pilot.ts` is now `resident.ts`, and three leftovers are gone. `copyAt` and `showShapes` stay with a reason. Two tests that failed by chance are repaired: the riding test compared the draws of single frames, which vary since CORE_46.
