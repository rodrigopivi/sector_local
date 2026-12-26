# GEN_22 — Stream regional content safely

Milestone: A3
Depends on: GEN_21, ENG_10
Priority: optional
Owner: unassigned
Writes: src/generative/streaming, src/generative/session.ts, src/generative/resources.ts, src/main.ts, src/plaza.ts, content/regions, tests/gen_22.test.mjs, tasks/evidence/GEN_22
Blocked by: none

## Outcome

Load and retire two adjacent regional packs using budgeted preparation, reuse and explicit ownership. Compare main-thread and worker approaches before adding complexity.

[Generative Framework](../GENERATIVE.md) · Streaming and caching · Suggested for Codex. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Cross, reverse, teleport and cancel during loading. Inject a failed resource, late completion and simultaneous requests. Maintain collision and mission continuity with no duplicate world objects.
- [ ] Measure initial transfer, cold and warm gaps, resource counts, peak memory and repeat visits. Keep a nonstreamed fallback and coordinate loading status with CORE_05. No dependency on deferred profiling work.
- [ ] Run the focused tests, scope and board checks. For runtime changes run the [checks for one card](../../AGENTS.md#tests) and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_22/README.md`. Next consumer — QA_29.
