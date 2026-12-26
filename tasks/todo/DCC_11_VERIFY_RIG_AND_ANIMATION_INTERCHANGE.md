# DCC_11 — Verify rig and animation interchange

Milestone: A3
Depends on: QA_32, GEN_39, GEN_41
Priority: optional
Owner: unassigned
Writes: tools/blender/characters, assets-source/blender/characters, tests/dcc_11.test.mjs, tasks/evidence/DCC_11
Blocked by: QA_32 must approve the relevant workflow before the coordinator releases this card.

## Outcome

Test Blender as an offline inspection and correction step for the existing resident rig and shared motion compiler.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [ ] Round-trip one licensed resident, outfit and approved clip using GEN_39 and GEN_41. Verify bind pose, joint order, skin weights, root ownership, scale, contacts and event timing.
- [ ] Compare original and corrected motion for foot drift, neck and collar seams and clothing penetration across body sizes. Check shape keys when available and preserve the existing face fallback.
- [ ] Report cleanup time and compressed cost. Return reusable corrections to the existing compiler. Respect QA_30 and QA_31 before any character adoption.

## Evidence and handoff

Pending. Record revision, exact inputs, permissions, commands, results, limits and next consumer in `tasks/evidence/DCC_11/README.md`. Run focused, scope and board checks. Run the [checks for one card](../../AGENTS.md#tests) for runtime changes and include matched evidence for visible changes.
