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

- [x] Check archived QA_12 and ENV_21 reports and available images. Distinguish unique captures from comparisons and identify the affected regions. Preserve all baselines.
- [x] Replay rainy Pileta under default and RAF timing in fresh Chrome launches on WebGL 2 and WebGPU with dry Pileta and rainy Catedral controls. Record build and renderer identity, seed, viewport, DPR, order, clock, paving readiness, frame hashes, per-channel maxima, pixel counts, bounds and page errors.
- [x] Vary one factor at a time in the diagnostic. Separate capture timing, texture streaming and water animation where feasible. Preserve transients and distinguish evidence from hypotheses. A bounded negative result is valid.
- [x] Deliver a documented command with an output directory, exact comparisons that fail on variation or page errors, focused offline tests and a recommendation for QA_03. Keep GPU experiments out of npm test. Do not change runtime code or relax any gate.

## Evidence and handoff

15 December 2026 · Iris 8dcea4a merged as 7a2e8fb. [Investigation](../evidence/QA_13/README.md) · [Coordinator checks](../evidence/QA_13/integration/README.md)

The archive and eight focused tests passed. Across nine runs on 0b62409, 15 captures differed on water and one on bronze and hedges out of 2,592 captures. Eight runs correctly returned nonzero. The combined suite passed 72/72 and the 48-capture integration replay was stable. The mechanism remains open. Retain exact comparison and QA_09 settling. QA_14 isolates layers without editing the game.
