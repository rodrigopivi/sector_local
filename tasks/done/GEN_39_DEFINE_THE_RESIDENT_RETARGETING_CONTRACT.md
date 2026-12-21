# GEN_39 — Define the resident retargeting contract

Milestone: A3
Depends on: ART_14, GEN_07, ANIM_06
Priority: optional
Owner: iris
Writes: tools/generative/rigs, content/fixtures/gen39, tests/gen_39.test.mjs, tasks/evidence/GEN_39
Blocked by: none

## Outcome

Describe the existing resident skeleton in a versioned rig map for GEN_41. Use the player rig as a comparison. Preserve both shipped skeletons. Use the shipped 14-bone MakeHuman control from [GEN_38](../evidence/GEN_38/README.md). Include relaxed arm swing in the stride review.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

## Acceptance

- [x] Specify joint names, parent order, bind and rest transforms, axes, scale, quaternion order, joint limits, optional fingers and neck attachment. Name the owner of root translation and yaw.
- [x] Retarget a hand-authored asymmetric pose and a stride onto three current resident statures. Verify left and right, sole height, reach, stride and round-trip transforms against recorded tolerances.
- [x] Reject missing required bones, bad scales, cycles and unsupported rig versions with source paths. Test optional joint fallback and deterministic export without downloading a body model.

## Evidence and handoff

2026-12-21 • 6af7039 and 1e973c3, integrated at c947217. [Contract](../../tools/generative/rigs/README.md) and [evidence](../evidence/GEN_39/README.md). Rig map v1 covers the shipped resident and player. An asymmetric pose and a stride meet the declared tolerances at three statures. Iris reviewed this card at the owner's request, without an independent review. The full npm test was not run because no runtime file changed. GEN_41 should key resident clips from the residents' own walk. Splayed hands need a separate card, and the relaxed arm swing still needs a human critique.
