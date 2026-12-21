# DCC_07 — Generate modular colonial facades

Milestone: A3
Depends on: DCC_06, GEN_13
Priority: optional
Owner: unassigned
Writes: assets-source/blender/architecture/facades, tools/blender/facades, tests/dcc_07.test.mjs, tasks/evidence/DCC_07
Blocked by: none

## Outcome

Use Geometry Nodes offline to supply reusable variants to GEN_13. Keep parcel placement in the city builder.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [ ] Map bounded width, floors, bay count, opening styles, balcony and seed inputs to the kit. Reject impossible bays and test independence from generation order.
- [ ] Build three contrasting façades including a corner and a slope. Verify matching anchors, full door clearance, street sightlines and no intrusion into sidewalks or crossings.
- [ ] Compare compressed bytes, draw calls, reuse and manual cleanup against existing frontages. Demonstrate a data-only selection from approved variants with the procedural fallback.

## Evidence and handoff

Pending. Record revision, exact inputs, permissions, commands, results, limits and next consumer in `tasks/evidence/DCC_07/README.md`. Run focused, scope and board checks. Run npm test for runtime changes and include matched evidence for visible changes.
