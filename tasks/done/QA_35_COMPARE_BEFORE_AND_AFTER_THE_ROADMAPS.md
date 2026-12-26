# QA_35 — Compare the game before and after the roadmaps

Milestone: A3
Depends on: QA_33
Priority: optional
Owner: warden
Writes: tasks/evidence/QA_35
Blocked by: none

## Outcome

Rodrigo was promised one comparison of the game from before the [engine](../ENGINE_IMPROVEMENTS.md) and [modules](../MODULARIZATION.md) roadmaps with the game after them. Before: the parent of `8dcad09`. After: main once MOD_22 is merged.

## Acceptance

- [x] Same machine, same places, old and new in turns, both renderers: start with a full and an empty store, processor and graphics time of a frame (standing, walking, riding), slowest frames of a walk, memory after leaving and coming back, size of the download.
- [x] Lines of game code, packages and tests, before and after.
- [x] What got worse is said as plainly as what got better, and what was not measured.
- [x] One page in plain words that the owner can read in a minute.

## Evidence and handoff

25 December 2026, `a454301` against `c8971c89`, five rounds each. [Comparison](../evidence/QA_35/README.md). Processor work per frame is about half (walking 10.4 to 5.3 ms on WebGPU), a return visit moves for good after 4.0 s instead of 8.7, a first visit after 9.8 s instead of 15.6. Worse: the loading card of a first visit on WebGPU stays 9.8 s instead of 6.1, and the chip takes longer for a standing picture, probably because of a slower clock. Laptop only. Only evidence changed, npm test not run for it.
