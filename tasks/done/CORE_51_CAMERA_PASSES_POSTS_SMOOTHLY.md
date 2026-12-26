# CORE_51 — Let the camera pass posts smoothly

Milestone: A3
Depends on: ANIM_11
Priority: optional
Owner: warden
Writes: src/follow.ts, tests/riding.integration.test.mjs, tests/core_51.test.mjs, tasks/evidence/CORE_51
Blocked by: none

## Outcome

The camera comes close at once when a lamp post or a parked bicycle stands between it and the player. [ANIM_11](../evidence/ANIM_11/README.md) counted what is left when getting on a bicycle: 253 of 606 views move more than 0.30 m in one frame, the worst 4 m. Keep the camera calm beside thin things, and never let it go inside a wall.

## Acceptance

- [x] Count the jumps with `camera.mjs` of ANIM_11 before and after, and also while walking and riding.
- [x] The camera is never inside a house, a wall or an arcade.
- [x] `tests/riding.integration.test.mjs` no longer depends on asking for the phase within 0.8 s.
- [x] Pictures of the movement for the owner to judge.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `0b36160`. [Evidence](../evidence/CORE_51/README.md). The camera looks past slight things that stand alone and still stops at walls, houses and arcades in the same frame. Jumps over 0.30 m beside lamp posts: 27 in 1,620 walks instead of 628; getting on a bicycle: 31 in 606 instead of 253. In open places every number is the same. Whoever stands still behind a palm is hidden for a second. The owner has not judged the movement yet; the merge can be reverted alone. npm test: 1450 pass, 7 skipped, one failed: `tests/gen_34.test.mjs` measures a walk by the clock, 2.65 m where 2.5 m are allowed; alone it passed 3 of 3 here and on main, and CORE_48 has repaired the test. Phones were not measured.
