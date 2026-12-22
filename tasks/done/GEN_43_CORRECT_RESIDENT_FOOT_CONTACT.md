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

- [x] Test dry and wet level ground, a sloped sidewalk, curb and Cathedral side stairs both ways at three statures. Record slip, sole gap, penetration and knee motion against the procedural control.
- [x] Exercise stops, turns, uneven frame intervals, missing samples and unreachable steps. Release planted feet on interruption and return to the existing gait without moving the collision root.
- [x] Compare near and crowd costs with contact correction enabled and disabled. Confirm a distant or reduced-motion resident can transition without snapping or retaining stale contacts.

## Evidence and handoff

2026-12-21 • 6d592df, integrated at aef24e1. [Evidence](../evidence/GEN_43/README.md). A walking resident plants its shoes on level ground, the sidewalk slope, curbs and the Cathedral side steps, sinking at most 10 mm. The ground has no wet state, so dry and wet contact are the same. The owner approved the merge. No detailed critique of the views was given, so that stays open for QA_31. All tests pass, run in separate groups; the browser group ran before the merge. Steep flights stay out of scope for the walk clip. No game route uses the solver yet.
