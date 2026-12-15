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

- [ ] Pin one revision and build an unchanged control plus isolated diagnostic builds in ignored scratch. Verify each intended change and fail on unexpected source. Do not edit tracked runtime sources, existing tools or baselines.
- [ ] Compare rainy Catedral on WebGL 2 in at least six fresh launches of 16 captures per case. Include an unchanged control and one different ripple order. If inconclusive, isolate veil, mist and ripples one at a time. Keep camera, time, renderer and paving fixed. Use dry Pileta and WebGPU controls to check any promising result.
- [ ] Compare within each variant. Report exact per-frame hashes, changes, bounds, channel maxima, build identity, errors and counts by launch. Retain first and last differences and distinguish the separate first-draw outlier. Keep nonzero diagnostic exits and all runs. Do not mask pixels or infer a fix from zero events.
- [ ] Supply rerunnable commands, offline fixture tests and a bounded recommendation for Codex. No photographic judgment or shipping fix.

## Evidence and handoff

Pending
