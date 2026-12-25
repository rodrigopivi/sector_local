# QA_34 — Measure the walk of a test in game time

Milestone: A3
Depends on: CORE_51
Priority: optional
Owner: unassigned
Writes: tests/gen_34.test.mjs, tasks/evidence/QA_34
Blocked by: none

## Outcome

`invalid encounters fall back to ordinary ?play on both renderers` holds a key for 0.7 s of real time and allows 2.5 m. In a full run of [CORE_51](../evidence/CORE_51/README.md) the busy machine let go later and the player had walked 2.65 m. Count the time or the frames of the game instead.

## Acceptance

- [ ] The test proves the same as before: the player can walk after the fallback, and only on foot.
- [ ] It passes ten times in a row on both renderers while the machine is busy.
- [ ] Look for other tests that hold a key by the clock and list them.

## Evidence and handoff

Pending.
