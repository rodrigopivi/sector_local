# GEN_39 — Define the resident retargeting contract

Milestone: A3
Depends on: ART_14, GEN_07, ANIM_06
Priority: optional
Owner: unassigned
Writes: tools/generative/rigs, content/fixtures/gen39, tests/gen_39.test.mjs, tasks/evidence/GEN_39
Blocked by: none

## Outcome

Describe the existing resident skeleton in a versioned rig map for GEN_41. Use the player rig as a comparison. Preserve both shipped skeletons. Use the shipped 14-bone MakeHuman control from [GEN_38](../evidence/GEN_38/README.md). Include relaxed arm swing in the stride review.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

## Acceptance

- [ ] Specify joint names, parent order, bind and rest transforms, axes, scale, quaternion order, joint limits, optional fingers and neck attachment. Name the owner of root translation and yaw.
- [ ] Retarget a hand-authored asymmetric pose and a stride onto three current resident statures. Verify left and right, sole height, reach, stride and round-trip transforms against recorded tolerances.
- [ ] Reject missing required bones, bad scales, cycles and unsupported rig versions with source paths. Test optional joint fallback and deterministic export without downloading a body model.

## Evidence and handoff

Pending. Record date, revision, inputs, changed paths, commands, results, limits and next consumer in `tasks/evidence/GEN_39/README.md`. Run focused checks and the board and scope checks. For runtime changes run npm test. For visible changes include matched views and a human critique.
