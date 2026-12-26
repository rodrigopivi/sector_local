# GEN_45 — Evaluate automatic garment fitting

Milestone: A3
Depends on: GEN_14, GEN_38, GEN_39
Priority: optional
Owner: unassigned
Writes: tools/generative/garmentFit, tests/gen_45.test.mjs, tasks/evidence/GEN_45
Blocked by: none

## Outcome

Test offline garment fitting against the GEN_14 slot and compatibility matrix. Retain its outfit IDs, shared atlas, authored exclusions and fallback behavior.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

## Acceptance

- [ ] Fit a top, lower garment and shoes to three body profiles. Use the shipped MakeHuman basis selected by [GEN_38](../evidence/GEN_38/README.md). Include the short profile and measure seated hip clipping. Check seated, walking, raised-arm and cycling poses.
- [ ] Measure exposed skin errors, intersections, joint deformation, UV distortion, bytes and fit time against authored garments. Reject unsupported combinations with an actionable slot path.
- [ ] Verify a repeatable fit, missing garment recovery and unchanged saved identities. Deliver a compatibility table and recommendation for GEN_46 without changing the wardrobe resolver.

## Evidence and handoff

Pending. Record date, revision, inputs, changed paths, commands, results, limits and next consumer in `tasks/evidence/GEN_45/README.md`. Run focused checks and the board and scope checks. For runtime changes run the [checks for one card](../../AGENTS.md#tests). For visible changes include matched views and a human critique.
