# GEN_43 — Correct resident foot contact

Milestone: A3
Depends on: GEN_42, ANIM_06, ART_18
Priority: optional
Owner: iris
Writes: src/generative/motion/contact, src/generative/motion/actions/resident.ts, tests/gen_42.test.mjs, tests/gen_43.test.mjs, tasks/evidence/GEN_43
Blocked by: none

## Outcome

Apply clip contact intervals to resident feet using installed city ground samples. Reuse the ANIM_06 approach and ART_18 resident behavior. Preserve player locomotion and route collision.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

## Acceptance

- [ ] Test dry and wet level ground, a sloped sidewalk, curb and Cathedral side stairs both ways at three statures. Record slip, sole gap, penetration and knee motion against the procedural control.
- [ ] Exercise stops, turns, uneven frame intervals, missing samples and unreachable steps. Release planted feet on interruption and return to the existing gait without moving the collision root.
- [ ] Compare near and crowd costs with contact correction enabled and disabled. Confirm a distant or reduced-motion resident can transition without snapping or retaining stale contacts.

## Evidence and handoff

Pending. Record date, revision, inputs, changed paths, commands, results, limits and next consumer in `tasks/evidence/GEN_43/README.md`. Run focused checks and the board and scope checks. For runtime changes run npm test. For visible changes include matched views and a human critique.
