# SL_71 — Thirty seconds more in mission 6

Milestone: B1
Depends on: SL_70
Priority: required
Owner: claude
Writes: src, tests, tasks/evidence
Blocked by: none

## Outcome

The owner found the time of «Ojos sobre el sillar» too short and asked for thirty seconds more.

## Acceptance

- [x] Every level has thirty seconds more: 4:30, 3:50 and 3:15. The offer names the new time.
- [x] A robot wins the mission by touch. Run the [checks for one card](../../AGENTS.md#tests).

## Evidence and handoff

Easy 270 s, normal 230 s, hard 195 s. The offer reads the time from the rules. Rule tests: 9 pass. Changed tests: 169 pass, 0 fail. Smoke tests pass.

A robot won by touch at normal and hard (`tasks/evidence/SL_67/play.mjs`). It first stopped twice because it noted the signs of a neighbour. Now it waits until the sight is on the person, and looks a second time.
