# GEN_21 — Compose world and gameplay profiles

Milestone: A3
Depends on: GEN_13, GEN_14, GEN_16, GEN_18, GEN_20, SL_02
Priority: optional
Owner: unassigned
Writes: src/generative/world, src/lighting.ts, src/rain.ts, src/main.ts, src/walk.ts, content/modes, tests/gen_21.test.mjs, tasks/evidence/GEN_21
Blocked by: none

## Outcome

Use SL_02 as the single capability owner. Resolve region, climate, perspective, movement, enabled actions, population and sound per mode. Demonstrate free exploration and a reversible rainy investigation on one map.

[Generative Framework](../GENERATIVE.md) · World and gameplay modes · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Verify timed or manual override, objective change, interruption, nested restore and cold reload. Preserve dry sunrise, indoor shelter, reduced motion and the active mission policy. Verify an eruption profile alone cannot enable the siege or disable it during M29.
- [ ] Reject impossible combinations before activation. Test mounted transitions, fallback camera and keyboard/touch access. Leave daily clock simulation to CORE_20.
- [ ] Run the focused tests, scope and board checks. For runtime changes run the [checks for one card](../../AGENTS.md#tests) and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_21/README.md`. Next consumer — GEN_22 and FX_07.
