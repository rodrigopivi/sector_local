# GEN_24 — Edit a scene visually

Milestone: A3
Depends on: GEN_23, GEN_21, ENG_12
Priority: optional
Owner: unassigned
Writes: tools/generative/editor, tests/gen_24.test.mjs, tasks/evidence/GEN_24
Blocked by: none

## Outcome

Build a development-only inspector for placing an actor, selecting a storefront variant, adjusting a shot and editing a dialogue cue. Reuse validation and previews.

[Generative Framework](../GENERATIVE.md) · Authoring and review · Suggested for Iris. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Round-trip a valid scene through edit, undo, redo, export and reload. Preserve IDs, versions and unrelated fields. Reject invalid edits before saving or previewing.
- [ ] Show local edits affect only the intended records and no editor code reaches the game. Supply an author walkthrough and document supported fields.
- [ ] Run the focused tests, scope and board checks. For runtime changes run the [checks for one card](../../AGENTS.md#tests) and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_24/README.md`. Next consumer — QA_29.
