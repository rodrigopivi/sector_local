# ANIM_04 — Animate landings

Milestone: A3
Depends on: ANIM_08
Priority: required
Owner: codex
Writes: src/protagonist.ts, src/gait.ts, src/jump.ts, tests/jump.test.mjs, tasks/evidence/ANIM_04
Blocked by: none

## Outcome

Blend takeoff, airborne and landing poses using vertical speed and ground contact.

## Acceptance

- [x] Check standing and running jumps, stairs and interrupted inputs.
- [x] Keep jump input responsive, avoid repeat launches and recover the correct gait.

## Evidence and handoff

2026-12-16 • 4982f1c integrated as fe53ad2. [Matched jump clips, measured paths and timing](../evidence/ANIM_04/README.md). Standing and sprint trajectories unchanged. Checked interrupted input, stairs, repeats and recovery at 30/60/120 Hz. Focused tests 42/42, npm test 190/190, python3 tests/test_dispatch.py 4/4 and python3 tasks/check.py passed. Left leg currently leads each jump. ANIM_06 covers individual foot heights.
