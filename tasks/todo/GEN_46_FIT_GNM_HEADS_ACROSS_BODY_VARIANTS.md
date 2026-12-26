# GEN_46 — Fit GNM heads across body variants

Milestone: A3
Depends on: GEN_27, GEN_45
Priority: optional
Owner: unassigned
Writes: tools/generative/bodyHeadFit, tests/gen_46.test.mjs, tasks/evidence/GEN_46
Blocked by: none

## Outcome

Extend the GEN_27 head fitting evidence across varied bodies and collars. Reuse the GEN_26 compiler and GEN_27 neck binding. Keep facial adoption under QA_30.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

## Acceptance

- [ ] Hold facial identity constant across three body profiles. Compare neck seam, skin and normal continuity, collar clipping, gaze direction and head scale in neutral, turn, nod and seated poses.
- [ ] Test missing or incompatible head data, rig versions and detail transitions. Restore the existing head without changing resident identity or leaving duplicate geometry.
- [ ] Report per-tier transfer, memory, joints and visual tradeoffs. Supply matched views for QA_30 and QA_31. Keep fitted assets offline until both applicable decisions pass.

## Evidence and handoff

Pending. Record date, revision, inputs, changed paths, commands, results, limits and next consumer in `tasks/evidence/GEN_46/README.md`. Run focused checks and the board and scope checks. For runtime changes run the [checks for one card](../../AGENTS.md#tests). For visible changes include matched views and a human critique.
