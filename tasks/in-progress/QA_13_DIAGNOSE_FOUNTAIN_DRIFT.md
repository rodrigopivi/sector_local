# QA_13 — Diagnose rainy fountain drift

Milestone: A2P
Depends on: ENV_21, QA_09
Priority: required
Owner: iris
Writes: tools/fountain-drift.mjs, tests/fountain-drift.test.mjs, tasks/evidence/QA_13
Blocked by: none

## Outcome

Explain or bound the intermittent wet Pileta differences in [ENV_21](../evidence/ENV_21/README.md) before QA_03. Deliver a repeatable engineering diagnostic on the assigned production build. Keep photographic review with Codex.

## Acceptance

- [ ] Check archived QA_12 and ENV_21 reports and available images. Distinguish unique captures from comparisons and identify the affected regions. Preserve all baselines.
- [ ] Replay rainy Pileta under default and RAF timing in fresh Chrome launches on WebGL 2 and WebGPU with dry Pileta and rainy Catedral controls. Record build and renderer identity, seed, viewport, DPR, order, clock, paving readiness, frame hashes, per-channel maxima, pixel counts, bounds and page errors.
- [ ] Vary one factor at a time in the diagnostic. Separate capture timing, texture streaming and water animation where feasible. Preserve transients and distinguish evidence from hypotheses. A bounded negative result is valid.
- [ ] Deliver a documented command with an output directory, exact comparisons that fail on variation or page errors, focused offline tests and a recommendation for QA_03. Keep GPU experiments out of npm test. Do not change runtime code or relax any gate.

## Evidence and handoff

Pending
