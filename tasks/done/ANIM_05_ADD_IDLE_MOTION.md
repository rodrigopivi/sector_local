# ANIM_05 — Add idle motion

Milestone: A3
Depends on: ANIM_03
Priority: required
Owner: iris
Writes: src/protagonist.ts, src/idle.ts, tests/idle.test.mjs, tasks/evidence/ANIM_05
Blocked by: none

## Outcome

Add quiet breathing, small gaze changes and relaxed weight shifts.

## Acceptance

- [x] Review a stationary conversation and the first step out of idle.
- [x] Prevent root drift, excessive head motion and idle camera sway. Respect reduced motion.
- [x] Per the owner’s December 17 request, Iris removes the protagonist’s backpack, straps and fittings in a separate commit. Keep the hoodie and cords, resident accessories and animation intact. Include front and back views.

## Evidence and handoff

17 December 2026 • Iris 7e6b975 and 3be4928, combined review 9645693. [Headless captures and measurements](../evidence/ANIM_05/README.md). The standing front view retains both hoodie cords and the rear is continuous with no straps. Small weight shifts blend into the first step with a fixed root. Conversation framing used a front orbit. No physical phone check. Simulated touch showed higher idle callback p95 on shadow refreshes. Scope and board clean, npm test 316/316 on the combined tree, production build and focused rerun 88/88 on main. ANIM_06 follows for uneven ground.
