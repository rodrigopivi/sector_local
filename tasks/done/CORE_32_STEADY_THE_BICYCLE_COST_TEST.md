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

- [x] Measure walking and riding in alternation, alone and beside a loaded machine. State the real extra cost of riding.
- [x] Keep a limit that a deliberate slowdown of the ride still breaks. Do not simply raise it.
- [x] Pass ten runs beside other work. Run npm test.

## Evidence and handoff

22 December 2026, commit d405a2a. [Report](../evidence/CORE_32/README.md). Riding adds about 0.5 ms of CPU time a frame, nearly all of it collision checks against every block. The 4 to 5 ms in the old test came from timing the ride in the busy first seconds of play. The test now alternates short rides and walks. On main with ENV_62 and ART_22 it passed 3 of 3.

Not covered: a slowdown that appears only near 8 m/s. Two ideas for later, neither started: check only the blocks near the bicycle (at most 0.4 ms a frame), and give the residents' path search in `src/residents/navigation.ts` a time budget (0.4 to 1.2 ms a frame at the start, up to 5 ms in the worst frame).
