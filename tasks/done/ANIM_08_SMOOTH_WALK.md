# ANIM_08 — Smooth walking steps

Milestone: A3
Depends on: ANIM_03
Priority: required
Owner: codex
Writes: src/gait.ts, tests/gait.test.mjs, tasks/evidence/ANIM_08
Blocked by: none

## Outcome

Remove the visible vibration on each walking step while preserving running.

## Acceptance

- [x] Check vertical motion and ground contact at 30 and 60 Hz including reduced motion.
- [x] Compare matched walking views and verify the running cycle remains intact.

## Evidence and handoff

2026-12-16 • ba76a25 merged as 1631016. [Matched walking cycles and timing](../evidence/ANIM_08/README.md). Peak walking displacement fell from 20.09 to 2.34 mm per frame at 60 Hz. Checked steady jog and sprint against 31718fb. Focused gait, turn and follow tests 20/20, npm test 183/183, python3 tests/test_dispatch.py 4/4 and python3 tasks/check.py passed. Flat paving only. ANIM_06 covers terrain placement.
