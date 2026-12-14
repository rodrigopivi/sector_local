# QA_10 — Measure startup transfer

Milestone: A2P
Depends on: FX_04
Priority: required
Owner: unassigned
Writes: tools/startup-budget.mjs, tests/startup-budget.test.mjs, tasks/evidence/QA_10
Blocked by: none

## Outcome

Give ART_03 a reproducible cold-load report for the current build and a rerunnable command for the optimized build. Read the scene and existing tools without editing them. Keep the initial view dry. Coordinate browser runs with QA_09 to avoid contention.

## Acceptance

- [ ] Use a fresh browser context and local production preview. Identify the first usable control, log the build commit, renderer, viewport, cache conditions, request names and bytes by type through that point.
- [ ] Compare transferred bytes against the brief's 30 MB target. Explain differences from decoded resource size and dist totals. List late downloads separately, including the on-demand rain module.
- [ ] Test the aggregation with a repeat request and a late-loaded resource. Save the command, machine-readable output and largest optimization candidates for ART_03. Leave compression and runtime changes to ART_03.

## Evidence and handoff

Pending
