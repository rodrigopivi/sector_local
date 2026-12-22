# CORE_29 — Smooth slow stretches on phones

Milestone: A3
Depends on: CORE_27
Priority: optional
Owner: iris
Writes: src/lighting.ts, src/gradualDraws.ts, src/shadowHold.ts, src/cities/arequipa/start.ts, src/pedestrians.ts, tests/core_29.test.mjs, tasks/evidence/CORE_29
Blocked by: none

## Outcome

After CORE_27 the owner's iPhone 14 still averages 18 to 26 fps in free play, with short freezes and one frame of 2.8 s near the start of Mercaderes. A frame that shows a new material for the first time is also drawn without shadows, on every device.

## Acceptance

- [x] Find what the long frames do, with the player walking from the plaza through Mercaderes, before changing anything.
- [x] Free play on the phone holds 30 fps most of the time, without freezes longer than a quarter of a second. Accepted by the owner with two longer frames, of 293 and 467 ms.
- [x] No frame lacks its shadows.
- [x] Desktop results do not get worse. The owner repeats the phone test.

## Evidence and handoff

2026-12-22 • e967530, integrated at 5399b25. [Evidence](../evidence/CORE_29/README.md). New objects are built a few per frame on phones, needless checks of shadow casters are gone, and no frame lacks its shadows. On the owner's iPhone 14 the longest frame in play fell from 2.8 to 0.47 s, and most ten-second stretches ran at 26 to 30 fps. 885 of 892 tests without a browser pass with 7 skipped, and 61 of 61 with one. The owner saw no freezes and accepted it. Left for later: two frames over 250 ms, 19 to 23 fps in parts of Mercaderes, and 568 MB of graphics memory there.
