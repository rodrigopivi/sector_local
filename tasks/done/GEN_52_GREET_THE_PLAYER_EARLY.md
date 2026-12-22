# GEN_52 — Greet the player early

Milestone: A3
Depends on: GEN_51
Priority: optional
Owner: iris
Writes: src/residents/visitor.ts, src/cities/arequipa/visitor.ts, src/cities/arequipa/start.ts, tests/gen_51.test.mjs, tests/gen_52.test.mjs, tasks/evidence/GEN_52
Blocked by: none

## Outcome

The owner could not find the GEN_51 resident without a console script. He goes to a bench first and greets nobody on the way. He now walks up to the player soon after coming in, stops where they can see him, waves, and then goes on with his day.

## Acceptance

- [x] At the usual start, with no input, he comes into view and waves within 40 seconds on both renderers.
- [x] He is there from the start, in one fixed place, together with the crowd and wherever the player looks or walks. This does not delay the start or the crowd.
- [x] He gives up after a few tries if the player keeps moving, and never follows them about. He does not come when the player is far away or on another floor.
- [x] He also greets on the way to a bench, gives up that seat, and sits afterwards.
- [x] The GEN_51 tests still pass: seats, routes, distances, evacuation and teardown.

## Evidence and handoff

2026-12-22 • 5e2daf9, integrated at 7e92301. [Evidence](../evidence/GEN_52/README.md). He stands on the path ahead from about half a second into play, wherever the player looks, and waved on screen in all 12 real starts on both renderers and in 6 more on the combined build. On the combined build, 813 of 819 non-browser tests pass with 6 skipped, and 61 of 61 browser tests. The owner tried it and accepted it. Loading him with the crowd adds about five slow frames in the first six seconds of play on WebGPU. The high tier was not measured.
