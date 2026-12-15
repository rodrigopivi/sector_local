# QA_10 — Measure startup transfer

Milestone: A2P
Depends on: FX_04
Priority: required
Owner: iris
Writes: tools/startup-budget.mjs, tests/startup-budget.test.mjs, tasks/evidence/QA_10
Blocked by: none

## Outcome

Give ART_03 a reproducible cold-load report for the current build and a rerunnable command for the optimized build. Read the scene and existing tools without editing them. Keep the initial view dry. Coordinate browser runs with QA_09 to avoid contention.

## Acceptance

- [x] Use a fresh browser context and local production preview. Identify the first usable control, log the build commit, renderer, viewport, cache conditions, request names and bytes by type through that point.
- [x] Compare transferred bytes against the brief's 30 MB target. Explain differences from decoded resource size and dist totals. List late downloads separately, including the on-demand rain module.
- [x] Test the aggregation with a repeat request and a late-loaded resource. Save the command, machine-readable output and largest optimization candidates for ART_03. Leave compression and runtime changes to ART_03.

## Evidence and handoff

14 December 2026 · Iris’s 0dd75c8 merged cleanly into main as 9d95964. [Original report](../evidence/QA_10/README.md) · [Combined results](../evidence/QA_10/integration.md) · [Integrated JSON](../evidence/QA_10/runs/integrated/startup-budget.json)

python3 tasks/dispatch.py scope QA_10 0dd75c8 verified the seven assigned paths. node --test tests/startup-budget.test.mjs passed both tests. node tools/startup-budget.mjs passed all four scenarios with 26,463,317 bytes through first control and rain loaded on demand. npm test passed 42/42. Local preview results leave host behavior, physical devices and asset streaming open. ART_03 uses this baseline, CORE_05 owns progress and retry, and REL_01 verifies deployment headers.
