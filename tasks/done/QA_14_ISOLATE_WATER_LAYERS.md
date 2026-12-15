# QA_14 — Isolate water layers

Milestone: A2P
Depends on: QA_13
Priority: optional
Owner: iris
Writes: tools/fountain-layers.mjs, tests/fountain-layers.test.mjs, tasks/evidence/QA_14
Blocked by: none

## Outcome

Test whether the recurring water pattern in [QA_13](../evidence/QA_13/README.md) persists with separate transparent draw orders or with individual water layers absent. Preserve the normal game and strict QA_13 comparison.

## Acceptance

- [x] Pin one revision and build an unchanged control plus isolated diagnostic builds in ignored scratch. Verify each intended change and fail on unexpected source. Do not edit tracked runtime sources, existing tools or baselines.
- [x] Compare rainy Catedral on WebGL 2 in at least six fresh launches of 16 captures per case. Include an unchanged control and one different ripple order. If inconclusive, isolate veil, mist and ripples one at a time. Keep camera, time, renderer and paving fixed. Use dry Pileta and WebGPU controls to check any promising result.
- [x] Compare within each variant. Report exact per-frame hashes, changes, bounds, channel maxima, build identity, errors and counts by launch. Retain first and last differences and distinguish the separate first-draw outlier. Keep nonzero diagnostic exits and all runs. Do not mask pixels or infer a fix from zero events.
- [x] Supply rerunnable commands, offline fixture tests and a bounded recommendation for Codex. No photographic judgment or shipping fix.

## Evidence and handoff

15 December 2026. Integrated 803719b as 8430f4a. [Iris’s evidence](../evidence/QA_14/README.md) and 50 archived reports independently recounted. Of 6,048 captures, 4,320 were rainy Catedral WebGL 2. Control changed in 14/1,536 frames versus 0/1,344 without the veil. The long comparison was 10/18 affected control launches versus 0/18. Batches clustered. Removing the veil changes 2,021 pixels, so this is diagnostic only. Ripple order was visually inert. The separate WebGPU bronze event remains. Kept all 15 strict failed runs. Zero page errors.

Combined npm test passed 86/86, including 11 focused tests. Rebuilt all five variants with node tools/fountain-layers.mjs build. Control matched dist exactly. Variant changes were confined to JS chunks and index.html. Reviewed archived captures without rerunning the long experiment. QA_15 isolates individual veil settings. QA_03 remains exact.
