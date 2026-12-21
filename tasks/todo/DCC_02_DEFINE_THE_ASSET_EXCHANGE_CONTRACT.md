# DCC_02 — Define the asset exchange contract

Milestone: A3
Depends on: GEN_03, GEN_05
Priority: optional
Owner: unassigned
Writes: tools/blender/contract, content/fixtures/dcc02, tests/dcc_02.test.mjs, tasks/evidence/DCC_02
Blocked by: none

## Outcome

Give authors, exporters and the city adapter a versioned asset description. Keep the existing pack schema stable.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [ ] Define stable asset and variant IDs, source and export revisions, digests, material slots, LOD bounds, sockets, optional proxy references, budgets and provenance. Separate author-only fields from shipping data.
- [ ] Specify metres, axes, origin, rotation, units and parent transforms. Test an asymmetric doorway with a marked hinge, threshold and facing vector against expected engine coordinates.
- [ ] Reject duplicate IDs, non-finite transforms, unresolved references, unsupported versions, remote paths and missing rights. Show how a validated local entry maps to a trusted catalog key.

## Evidence and handoff

Pending. Record revision, exact inputs, permissions, commands, results, limits and next consumer in `tasks/evidence/DCC_02/README.md`. Run focused, scope and board checks. Run npm test for runtime changes and include matched evidence for visible changes.
