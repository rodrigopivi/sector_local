# DCC_12 — Verify vehicle and prop interchange

Milestone: A3
Depends on: QA_32, VEH_04, GEN_08
Priority: optional
Owner: unassigned
Writes: tools/blender/props, assets-source/blender/props, tests/dcc_12.test.mjs, tasks/evidence/DCC_12
Blocked by: QA_32 must approve the relevant workflow before the coordinator releases this card.

## Outcome

Compare a modular bicycle and a repeatable street prop with current assets. Hand off to GEN_15 and GEN_16.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [ ] Preserve wheel centres, steering axis, saddle, crank, pedal and hand sockets. Compare mounted, riding, reversing and dismounted poses against the current bicycle.
- [ ] Place the prop on a slope and instance it along a street. Verify grounding, sidewalk clearance, material reuse and unchanged collision. Test one missing visual variant.
- [ ] Report draw cost, bytes, visual gains and remaining alignment errors. Leave steering, traffic, navigation and save ownership unchanged.

## Evidence and handoff

Pending. Record revision, exact inputs, permissions, commands, results, limits and next consumer in `tasks/evidence/DCC_12/README.md`. Run focused, scope and board checks. Run the [checks for one card](../../AGENTS.md#tests) for runtime changes and include matched evidence for visible changes.
