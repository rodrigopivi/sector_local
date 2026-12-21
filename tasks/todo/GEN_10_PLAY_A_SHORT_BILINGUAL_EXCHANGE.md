# GEN_10 — Play a short bilingual exchange

Milestone: A3
Depends on: GEN_03, GEN_04, ART_12
Priority: required
Owner: unassigned
Writes: src/generative/dialogue/pilot.ts, content/pilot/dialogue.json, tests/gen_10.test.mjs, tasks/evidence/GEN_10
Blocked by: none

## Outcome

Interpret speaker IDs, localized text, gesture cues and an optional local clip reference. A two-line greeting and reply must work with subtitles alone.

[Generative Framework](../GENERATIVE.md) · Dialogue and voices · Suggested for Iris. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Test Spanish default, English selection, missing translation policy, mute, blocked audio, missing clip, skip and fast double advance. Do not synthesize or fetch speech during play.
- [ ] Verify gestures and subtitle order follow speaker changes, cancellation releases audio and one completion event fires. Check narrow touch layout with long labels.
- [ ] Run the focused tests, scope and board checks. For runtime changes run npm test and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_10/README.md`. Next consumer — GEN_12 and GEN_19.
