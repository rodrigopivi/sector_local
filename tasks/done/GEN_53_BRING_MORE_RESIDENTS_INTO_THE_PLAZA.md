# GEN_53 — Bring more residents into the plaza

Milestone: A3
Depends on: GEN_52, CORE_26
Priority: optional
Owner: iris
Writes: src/residents/visitor.ts, src/cities/arequipa/visitor.ts, src/cities/arequipa/start.ts, tests/gen_51.test.mjs, tests/gen_52.test.mjs, tests/gen_53.test.mjs, tasks/evidence/GEN_53
Blocked by: none

## Outcome

One resident strolls, greets and sits with the motion adopted in QA_31. The owner likes him and he is alone. Add a few more people who live the same way, with their own looks, statures, starting places and habits. Measure the cost to decide how many.

## Acceptance

- [x] At least three more residents, women and men, are in the plaza soon after play begins. They differ in looks, stature, pace and plans. The first one behaves as in GEN_52.
- [x] Only the first walks up to the player. The others greet when the player is near, and two people never raise their hands at the same moment.
- [x] Nobody shares a seat, walks through anybody or gets stuck, in long seeded runs with the crowd. Evacuation, return and teardown leave nothing behind for any of them.
- [x] Start of play and frame times are compared with one resident on both renderers. The number of residents follows from that.
- [x] Views of each new person walking, greeting and sitting go to the owner for a critique.

## Evidence and handoff

2026-12-22 • f1df293, integrated at b361e04. [Evidence](../evidence/GEN_53/README.md). A student, a grandfather and a neighbour join the first resident. They arrive once the crowd is complete, and only the first walks up to the player. Two older faults that could leave someone standing for good are fixed. In six eight-minute lives nobody stood still for more than 19 seconds outside a bench. The start of play and frame times match one resident on both renderers on the low tier. 824 of 831 non-browser tests pass with 7 skipped, and 61 of 61 browser tests. The game code is the same on the combined build, where the build and the 38 related tests pass. The owner tried it and approved the looks and motion. The high tier was not timed, and phones wait for CORE_25.
