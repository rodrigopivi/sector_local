# CORE_51 — Let the camera pass posts smoothly

Milestone: A3
Depends on: ANIM_11
Priority: optional
Owner: unassigned
Writes: src/follow.ts, tests/riding.integration.test.mjs, tests/core_51.test.mjs, tasks/evidence/CORE_51
Blocked by: none

## Outcome

The camera comes close at once when a lamp post or a parked bicycle stands between it and the player. [ANIM_11](../evidence/ANIM_11/README.md) counted what is left when getting on a bicycle: 253 of 606 views move more than 0.30 m in one frame, the worst 4 m. Keep the camera calm beside thin things, and never let it go inside a wall.

## Acceptance

- [ ] Count the jumps with `camera.mjs` of ANIM_11 before and after, and also while walking and riding.
- [ ] The camera is never inside a house, a wall or an arcade.
- [ ] `tests/riding.integration.test.mjs` no longer depends on asking for the phase within 0.8 s.
- [ ] Pictures of the movement for the owner to judge.
- [ ] Run npm test.

## Evidence and handoff

Pending.
