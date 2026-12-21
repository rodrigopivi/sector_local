# GEN_44 — Align sitting with seat anchors

Milestone: A3
Depends on: GEN_43
Priority: optional
Owner: unassigned
Writes: src/generative/motion/seating, content/fixtures/gen44, tests/gen_44.test.mjs, tasks/evidence/GEN_44
Blocked by: none

## Outcome

Deliver the continuous walk, climb, greet, sit and stand demonstration for QA_31. Use a plaza bench and a second seat with a different height and yaw.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

Check the [GEN_38 arm critique](../evidence/GEN_38/README.md#visual-critique) in the matched views. Show relaxed, slightly asymmetric arms with seated hands supported by the thighs across statures. Flag hovering hands and clothing intersections.

## Acceptance

- [ ] Resolve approach, clearance, facing, pelvis target and feet from one seat transform. Test three statures on flat and graded ground. Keep one actor and one reservation through approach, turn, descent, seated idle, rise and exit.
- [ ] Capture side and front views frame by frame. Assert continuous visibility, grounded feet and bounded pelvis movement. Measure seat gap, clipping and foot slip against the baseline. Include a failing sink or teleport fixture.
- [ ] Interrupt each phase, remove or occupy the seat and try a blocked approach. Release the seat exactly once, recover to valid ground and preserve navigation. Recheck the whole sequence on both renderers.

## Evidence and handoff

Pending. Record date, revision, inputs, changed paths, commands, results, limits and next consumer in `tasks/evidence/GEN_44/README.md`. Run focused checks and the board and scope checks. For runtime changes run npm test. For visible changes include matched views and a human critique.
