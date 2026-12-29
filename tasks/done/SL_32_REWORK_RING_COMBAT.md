# SL_32 — Rework ring combat after the first playtest

Milestone: B1
Depends on: SL_30
Priority: required
Owner: codex
Writes: src/cities/arequipa/ring, src/game/ring.ts, tests/sl_30.test.mjs, tasks/evidence/SL_32
Blocked by: none

## Outcome

Replace waiting for prompts with fast, player-led fights. Keep all three rounds and the campaign handoff.

## Acceptance

- [x] Attack first, move in and out of reach, chain light and heavy strikes and punish a miss.
- [x] Test timing, opponents, touch and keyboard, pause, loss, retry, replay and saved progress.
- [x] Check both renderers and record input response, frame cost and visuals.

## Evidence and handoff

2026-12-29. Merged fc39ff87 in d84c6895. Both live servers showed six controls and J reduced health from 145 to 135 before any defence. Changed tests passed 146 with one optional skip. All three smoke checks passed. [Playthrough, response and limitations](../evidence/SL_32/README.md).
