# GEN_52 — Greet the player early

Milestone: A3
Depends on: GEN_51
Priority: optional
Owner: unassigned
Writes: src/residents/visitor.ts, src/cities/arequipa/visitor.ts, src/cities/arequipa/start.ts, tests/gen_51.test.mjs, tests/gen_52.test.mjs, tasks/evidence/GEN_52
Blocked by: the owner trying the finished branch codex/gen_52-iris (5e2daf9)

## Outcome

The owner could not find the GEN_51 resident without a console script. He goes to a bench first and greets nobody on the way. He now walks up to the player soon after coming in, stops where they can see him, waves, and then goes on with his day.

## Acceptance

- [ ] At the usual start, with no input, he comes into view and waves within 40 seconds on both renderers.
- [ ] He is there from the start, in one fixed place, together with the crowd and wherever the player looks or walks. This does not delay the start or the crowd.
- [ ] He gives up after a few tries if the player keeps moving, and never follows them about. He does not come when the player is far away or on another floor.
- [ ] He also greets on the way to a bench, gives up that seat, and sits afterwards.
- [ ] The GEN_51 tests still pass: seats, routes, distances, evacuation and teardown.

## Evidence and handoff

Pending. Record date, revision, commands, results and limits in `tasks/evidence/GEN_52/README.md`.
