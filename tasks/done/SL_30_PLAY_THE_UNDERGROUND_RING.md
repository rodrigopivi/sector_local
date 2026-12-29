# SL_30 — Play The Underground Ring

Milestone: B1
Depends on: SL_29
Priority: required
Owner: codex
Writes: content/scenarios/arequipa.json, src/cities/arequipa/opening.ts, src/cities/arequipa/takedown.ts, src/cities/arequipa/start.ts, src/cities/arequipa/ring, src/game/ring.ts, tests/sl_18.test.mjs, tests/sl_30.test.mjs, tasks/evidence/SL_30
Blocked by: none

## Outcome

Rodrigo validated the opening and requested M03 now. Implement the first SL_04 encounter independently. Keep the formal SL_03 and QA_05 reviews open.

## Acceptance

- [x] Continue or resume after M02. Stage a nighttime backstreet courtyard with three escalating bare-knuckle rounds and readable counter timing.
- [x] Provide keyboard and touch controls, pause, retry, exit, bilingual guidance, reduced motion, rewards and replay without duplicate grants.
- [x] Check campaign state and combat rules, play through the encounter and verify restoration and both renderers.

## Evidence and handoff

2026-12-29. Integrated 5b81914d in 10f9c07e. Both live addresses resumed M03 and entered the first exchange from a test M02 save. 187 tests passed, one optional test skipped and three smoke checks passed. See [playthrough](../evidence/SL_30/README.md). Player feedback calls for faster, player-driven combat in a follow-up.
