# ENG_01 — Measure where the time goes

Milestone: A3
Depends on: CORE_43
Priority: optional
Owner: unassigned
Writes: tools/engine/profile, tests/eng_01.test.mjs, tasks/evidence/ENG_01
Blocked by: none

## Outcome

Profile CPU, GPU, memory, loading and input on repeatable routes. Includes the slowest places of the first step (CORE_42) and uses the table of CORE_44. Phone cells stay marked as not measured until Rodrigo tests.

Part of the [engine roadmap](../ENGINE_IMPROVEMENTS.md).

## Acceptance

- [ ] Identify the dominant stalls and establish budgets before trialing replacements.
- [ ] Deliver traces and a ranked list of causes with confidence levels.
- [ ] Repeat the WebGL 2 lap of CORE_43 at least five times against the version before, and name its frames over 100 ms.
- [ ] Run npm test.

## Evidence and handoff

Pending.
