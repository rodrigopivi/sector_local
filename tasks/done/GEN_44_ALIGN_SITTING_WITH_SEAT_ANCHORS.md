# GEN_44 — Align sitting with seat anchors

Milestone: A3
Depends on: GEN_43
Priority: optional
Owner: iris
Writes: src/generative/motion/seating, content/fixtures/gen44, tests/gen_44.test.mjs, tasks/evidence/GEN_44
Blocked by: none

## Outcome

Deliver the continuous walk, climb, greet, sit and stand demonstration for QA_31. Use a plaza bench and a second seat with a different height and yaw.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

Check the [GEN_38 arm critique](../evidence/GEN_38/README.md#visual-critique) in the matched views. Show relaxed, slightly asymmetric arms with seated hands supported by the thighs across statures. Flag hovering hands and clothing intersections.

## Acceptance

- [x] Resolve approach, clearance, facing, pelvis target and feet from one seat transform. Test three statures on flat and graded ground. Keep one actor and one reservation through approach, turn, descent, seated idle, rise and exit.
- [x] Capture side and front views frame by frame. Assert continuous visibility, grounded feet and bounded pelvis movement. Measure seat gap, clipping and foot slip against the baseline. Include a failing sink or teleport fixture.
- [x] Interrupt each phase, remove or occupy the seat and try a blocked approach. Release the seat exactly once, recover to valid ground and preserve navigation. Recheck the whole sequence on both renderers.

## Evidence and handoff

2026-12-21 • 86823e6, integrated at ca5d497. [Evidence](../evidence/GEN_44/README.md). One seat transform now gives a resident its stand, facing, pelvis and feet, held through one reservation that is freed once. Three bodies sit on an installed bench and on a demonstration block on the sidewalk slope. The whole route passed every frame check on WebGPU and WebGL 2. The owner approved the sitting views on 2026-12-21: "Yes, it looks good." Walking down the front steps still sinks a shoe up to 65 mm. After the merge all tests pass, run in groups. One bicycle frame-interval check failed beside other browser tests and passed alone. No game route uses seating yet.
