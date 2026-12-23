# CORE_32 — Steady the bicycle cost test

Milestone: A3
Depends on: CORE_31
Priority: optional
Owner: iris-3
Writes: tests/riding.integration.test.mjs, tasks/evidence/CORE_32
Blocked by: none

## Outcome

`tests/riding.integration.test.mjs` compares the CPU time of riding with walking a few seconds later. It often fails in a full npm test on a busy machine and passes alone. On 22 December 2026 it read 13.09 ms against a limit of 12.77, 12.23 against 12.11 and 12.10 against 11.63. Make it answer the real question: does riding cost much more than walking?

**Correction, same evening.** It also failed alone: 9.45 ms riding against 5.23 walking. In all five recorded failures riding costs 4.1 to 4.9 ms more, whatever the load. Treat it as a possible real cost, find where it goes and whether it grew, and only then settle the test.

## Acceptance

- [ ] Measure walking and riding in alternation, alone and beside a loaded machine. State the real extra cost of riding.
- [ ] Keep a limit that a deliberate slowdown of the ride still breaks. Do not simply raise it.
- [ ] Pass ten runs beside other work. Run npm test.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/CORE_32/README.md`.
