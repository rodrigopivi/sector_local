# GEN_23 — Build authoring checks and previews

Milestone: A3
Depends on: QA_28
Priority: optional
Owner: unassigned
Writes: tools/generative/author, src/generative/author, content/fixtures/author, tests/gen_23.test.mjs, tasks/evidence/GEN_23
Blocked by: none

## Outcome

Provide local validate, explain, inspect anchors, preview and diff commands using the same compiler and resolver. Give editors completion hints from the schema.

[Generative Framework](../GENERATIVE.md) · Authoring and review · Suggested for Iris. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Show exact source paths for broken references, expansion defaults, missing translations and invalid transforms. Preview a changed pilot without overwriting authored files.
- [ ] Compare preview and runtime outputs and reject stale compiled packs. Confirm development tools and fixture content stay outside production bundles.
- [ ] Run the focused tests, scope and board checks. For runtime changes run the [checks for one card](../../AGENTS.md#tests) and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_23/README.md`. Next consumer — GEN_24.
