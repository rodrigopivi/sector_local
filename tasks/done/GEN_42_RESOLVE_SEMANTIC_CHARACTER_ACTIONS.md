# GEN_42 — Resolve semantic character actions

Milestone: A3
Depends on: GEN_41, SL_01, GEN_07
Priority: optional
Owner: iris
Writes: src/generative/motion/actions, content/fixtures/gen42, tests/gen_42.test.mjs, tasks/evidence/GEN_42
Blocked by: none

## Outcome

Resolve bounded actor, action, style and anchor references into deterministic clip or procedural requests. Expose one optional resident adapter to GEN_43, GEN_44 and GEN_47.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

## Acceptance

- [x] Use GEN_03 validation and GEN_04 identity streams. Test unsupported action, missing anchor, incompatible rig, invalid style and unknown versions before activation. A valid optional clip may fall back to current motion.
- [x] Replay walk, turn and greet with two data-only styles. Verify identical choices under actor reordering and frame-rate changes. Confirm walking remains controlled by navigation and a marker cannot advance an objective.
- [x] Use GEN_05 for shared leases. Exercise cancellation, reduced motion, stale preparation, missing clips and ten mount cycles. Preserve GEN_36 cue ownership and the default route.

## Evidence and handoff

2026-12-21 • cb561f6, integrated at d1d1c69. [Evidence](../evidence/GEN_42/README.md). A data file now gives a resident walk, turn and greet requests in two styles, with the resident's own motion as the fallback. The owner approved the merge. Their critique of the views is still open and belongs to QA_31. All tests pass, though not in one uninterrupted npm test run. The walk slips up to 21.6 mm, which GEN_43 corrects. No game route uses the adapter yet.
