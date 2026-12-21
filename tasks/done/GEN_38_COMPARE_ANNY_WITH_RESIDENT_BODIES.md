# GEN_38 — Compare Anny with resident bodies

Milestone: A3
Depends on: ART_14, GEN_07
Priority: optional
Owner: iris
Writes: tools/generative/bodies, tests/gen_38.test.mjs, tasks/evidence/GEN_38
Blocked by: none

## Outcome

Decide whether Anny improves on the shipped MakeHuman body basis. Keep the current resident as the control for GEN_39 and GEN_45.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

## Acceptance

- [x] Pin the Anny revision, rig, topology, inputs and terms. Audit downloads before use. Exclude restricted assets and optional SMPL dependencies. If rights are unclear, record a hold and supply the control measurements.
- [x] Compare one fictional resident at short, reference and tall statures with varied builds. Match actual height, stance, camera and clothes. Measure joint locations, shoulder and knee deformation, silhouette and garment penetration while walking and seated.
- [x] Measure compressed bytes, bone count, peak memory and build time. Repeat clean builds and compare hashes. Recommend keep, adapt or hold with reasons. Keep all models outside the browser.

## Evidence and handoff

2026-12-21 • cdb7ebb and 8087b9a, integrated at 76a2155. [Comparison and owner critique](../evidence/GEN_38/README.md). Keep the 14-bone MakeHuman control. Nine builds of one adult in one outfit showed mixed deformation and garment results. Combined build and 6/6 focused tests passed including offline array hash reproduction. No runtime changes or device tests. The full game suite was outside this offline comparison.
