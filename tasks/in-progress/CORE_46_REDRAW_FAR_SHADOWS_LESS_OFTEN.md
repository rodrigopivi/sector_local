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

- [ ] No swimming, popping or late shadow while riding and turning, seen in pictures of moving frames.
- [ ] Work and chip time before and after.
- [ ] Adopt or reject. No switch stays.
- [ ] Run npm test.

## Evidence and handoff

Pending.
