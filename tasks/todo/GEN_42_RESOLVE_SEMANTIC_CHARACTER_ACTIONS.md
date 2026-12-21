# GEN_42 — Resolve semantic character actions

Milestone: A3
Depends on: GEN_41, SZ_01, GEN_07
Priority: optional
Owner: unassigned
Writes: src/generative/motion/actions, content/fixtures/gen42, tests/gen_42.test.mjs, tasks/evidence/GEN_42
Blocked by: none

## Outcome

Resolve bounded actor, action, style and anchor references into deterministic clip or procedural requests. Expose one optional resident adapter to GEN_43, GEN_44 and GEN_47.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

## Acceptance

- [ ] Use GEN_03 validation and GEN_04 identity streams. Test unsupported action, missing anchor, incompatible rig, invalid style and unknown versions before activation. A valid optional clip may fall back to current motion.
- [ ] Replay walk, turn and greet with two data-only styles. Verify identical choices under actor reordering and frame-rate changes. Confirm walking remains controlled by navigation and a marker cannot advance an objective.
- [ ] Use GEN_05 for shared leases. Exercise cancellation, reduced motion, stale preparation, missing clips and ten mount cycles. Preserve GEN_36 cue ownership and the default route.

## Evidence and handoff

Pending. Record date, revision, inputs, changed paths, commands, results, limits and next consumer in `tasks/evidence/GEN_42/README.md`. Run focused checks and the board and scope checks. For runtime changes run npm test. For visible changes include matched views and a human critique.
