# SL_22 — Ground mission waypoints and pose the air rifle

Milestone: A3
Depends on: SL_19
Priority: required
Owner: codex
Writes: src/cities/arequipa/opening.ts, src/cities/arequipa/opening.css, src/cities/arequipa/cleanPlaza.ts, src/cities/arequipa/waypoint.ts, src/airRifle.ts, src/walk.ts, src/protagonist.ts, tests/sl_22.test.mjs, tasks/evidence/SL_22
Blocked by: none

## Outcome

Guide players to opening interaction areas and make shoulder aim and firing visible in Operation Clean Plaza.

## Acceptance

- [x] Mark M01 and M02 anchors with ground radius, distance, direction and arrival feedback. Hide when inactive.
- [x] Show a two-handed air rifle, aimed posture and shot feedback during M01. Preserve shoulder swaps, reduced motion and exploration cleanup.
- [x] Verify desktop and landscape touch views, trigger distance, cancellation and completion.

## Evidence and handoff

2026-12-22 • ef012bd integrated as 40278c3. [Evidence](../evidence/SL_22/README.md). Both opening anchors, shoulder swap, carry and recoil verified in Chrome desktop and landscape touch emulation. Type checking passed, combined build identical, 34 focused checks passed. Full suite 820 passed, two skipped, three timing failures in riding and startup measurement. Both files passed sequentially, 5/5.
