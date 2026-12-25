# CORE_46 — Redraw far shadows less often on computers

Milestone: A3
Depends on: ENG_01, MOD_20
Priority: optional
Owner: iris
Writes: src/lighting.ts, src/shadowHold.ts, tests/plaza.test.mjs, tasks/evidence/ENG_10/mounts.mjs, tests/core_46.test.mjs, tasks/evidence/CORE_46
Blocked by: none

## Outcome

[ENG_01](../evidence/ENG_01/README.md): a moving view draws all three shadow layers in every frame, 2 ms of work in the plaza and about 4 ms of the graphics chip while riding. Phones already keep the far layers for some frames. Try the same on computers.

## Acceptance

- [x] No swimming, popping or late shadow while riding and turning, seen in pictures of moving frames.
- [x] Work and chip time before and after.
- [x] Adopt or reject. No switch stays.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `f17e913`: npm test 1432 pass, 7 skipped, 0 failed. [Evidence](../evidence/CORE_46/README.md). Computers keep the middle shadow layer for 2 frames and the far one for 4, so 1.7 layers are drawn per frame instead of 3. 0.2 to 0.9 ms less work per moving frame, nothing while standing, at most 0.015 % of the picture differs visibly. A gain of the graphics chip could not be shown. Phones keep their own rule and were not measured.
