# ANIM_03 — Turn with weight

Milestone: A3
Depends on: ANIM_02
Priority: required
Owner: codex
Writes: src/protagonist.ts, src/walk.ts, src/turn.ts, tests/turn.test.mjs, tasks/evidence/ANIM_03
Blocked by: none

## Outcome

Shift weight through the pelvis, torso and shoulders during turns.

## Acceptance

- [x] Review slow pivots and full speed reversals from front and rear.
- [x] Keep camera orbit independent and reduce lean with reduced motion.

## Evidence and handoff

2026-12-16 • cc1d584 merged as 6728cac. Reviewed four front/rear [matched turn sequences](../evidence/ANIM_03/README.md). Knee compression and shoulder lead begin under braking. Headless draw counts unchanged. Some sole swivel remains on tight pivots. Focused turn, gait and follow tests 17/17, npm test 165/165, python3 tasks/check.py passed. ANIM_04 covers jumps.
