# SL_33 — Make the ring a fighting game

Milestone: B1
Depends on: SL_32
Priority: required
Owner: claude
Writes: src/cities/arequipa/ring, src/game/ring.ts, tests/sl_30.test.mjs, tests/sl_33.test.mjs, tasks/evidence/SL_33
Blocked by: none

## Outcome

Rodrigo played M03 after SL_32 on 29 December 2026 and found the fights slow, with movements too simple, nothing like a real fighting game. Rebuild the combat, the opponents and the animation. Keep the three rounds, the courtyard and the campaign handoff.

## Acceptance

- [x] Punches, kicks, heavy blows, crouching, jumping, dashes, high and low guard, parries, chains, a launcher and a special attack, all with keyboard and touch.
- [x] Three opponents that react, each with a style of their own. A new player can win on Easy, and mashing one button does not win on Normal.
- [x] Whole body poses, with weight, reactions, falls and a slow knockout. No flashes of light, and reduced motion removes shake and slow motion.
- [x] Pause, loss, retry, leave, replay and the save work on both renderers. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Played through with keyboard on WebGPU and with touch at the size of a phone on WebGL 2. [Evidence](../evidence/SL_33/README.md). Changed tests: 150 passed, 1 skipped. Smoke test: 3 passed. The full suite is owed before the next push. The sounds were not listened to, and a real phone was not used.
