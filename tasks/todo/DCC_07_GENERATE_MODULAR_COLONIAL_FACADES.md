# DCC_07 — Generate modular colonial facades

Milestone: A3
Depends on: DCC_26, GEN_13, GEN_54
Priority: optional
Owner: unassigned
Writes: assets-source/blender/architecture/facades, tools/blender/facades, tests/dcc_07.test.mjs, tasks/evidence/DCC_07
Blocked by: none

## Outcome

Add house types beyond today's seven, made from the kit (DCC_06) and chosen by a `row` or `house` record of `world-builder` (GEN_54). Base each type on photographs of real houses, Rodrigo's first. Placement stays with `world-builder`. Each new type needs a `style` record and a drawing for the same name in the game.

Follow the [Blender workflow](../BLENDER.md). Reserve any additional integration files before editing shared consumers.

## Acceptance

- [ ] Map bounded width, floors, bay count, opening styles, balcony and seed inputs to the kit. Reject impossible bays and test independence from generation order.
- [ ] Build three contrasting façades including a corner and a slope. Verify matching anchors, full door clearance, street sightlines and no intrusion into sidewalks or crossings.
- [ ] Compare compressed bytes, draw calls, reuse and manual cleanup against existing frontages. Demonstrate a data-only selection from approved variants with the procedural fallback.

## Evidence and handoff

Pending. Record revision, exact inputs, permissions, commands, results, limits and next consumer in `tasks/evidence/DCC_07/README.md`. Run focused, scope and board checks. Run the [checks for one card](../../AGENTS.md#tests) for runtime changes and include matched evidence for visible changes.
