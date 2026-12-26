# GEN_19 — Resolve dialogue and voice profiles

Milestone: A3
Depends on: QA_28
Priority: optional
Owner: unassigned
Writes: src/generative/dialogue/voices.ts, src/generative/dialogue/branches.ts, content/voices, content/dialogues, assets/runtime/voices, tests/gen_19.test.mjs, tasks/evidence/GEN_19
Blocked by: none

## Outcome

Add conditional dialogue, voice identity, locale, timing, gesture and subtitle definitions. Use rights-cleared local clips and subtitle fallback.

[Generative Framework](../GENERATIVE.md) · Dialogue and voices · Suggested for Iris. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Author two branches with a shared line and a missing recording. Validate locale coverage, speaker compatibility, duration, sourcing and consent. Compare voice reuse and bytes by locale.
- [ ] Test loss of audio, mute, skip, reload, denial of autoplay and out-of-range speakers. No remote service, runtime model or mandatory voice download. Keep subtitle timing independent of playback success.
- [ ] Run the focused tests, scope and board checks. For runtime changes run the [checks for one card](../../AGENTS.md#tests) and the applicable compatibility and cost checks. Include matched views for visible changes.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/GEN_19/README.md`. Next consumer — GEN_20.
