# GEN_38 — Compare Anny with resident bodies

Milestone: A3
Depends on: ART_14, GEN_07
Priority: optional
Owner: unassigned
Writes: tools/generative/bodies, tests/gen_38.test.mjs, tasks/evidence/GEN_38
Blocked by: none

## Outcome

Decide whether Anny improves on the shipped MakeHuman body basis. Keep the current resident as the control for GEN_39 and GEN_45.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

## Acceptance

- [ ] Pin the Anny revision, rig, topology, inputs and terms. Audit downloads before use. Exclude restricted assets and optional SMPL dependencies. If rights are unclear, record a hold and supply the control measurements.
- [ ] Compare one fictional resident at short, reference and tall statures with varied builds. Match actual height, stance, camera and clothes. Measure joint locations, shoulder and knee deformation, silhouette and garment penetration while walking and seated.
- [ ] Measure compressed bytes, bone count, peak memory and build time. Repeat clean builds and compare hashes. Recommend keep, adapt or hold with reasons. Keep all models outside the browser.

## Evidence and handoff

Pending. Record date, revision, inputs, changed paths, commands, results, limits and next consumer in `tasks/evidence/GEN_38/README.md`. Run focused checks and the board and scope checks. For runtime changes run npm test. For visible changes include matched views and a human critique.
