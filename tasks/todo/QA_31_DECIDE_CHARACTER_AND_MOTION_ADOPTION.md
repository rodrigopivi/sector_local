# QA_31 — Decide character and motion adoption

Milestone: A3
Depends on: GEN_38, GEN_44, GEN_50
Priority: optional
Owner: unassigned
Writes: tasks/evidence/QA_31
Blocked by: none

## Outcome

Independently review the complete resident demonstration against the current build. Record pass, hold or reject per feature and quality tier. This gate is mandatory for adoption of any candidate.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

## Acceptance

- [ ] Replay the shared route with three statures, a fixed crowd and a second data-only action sequence. Compare gait, gestures, contacts, continuity, input and cancellation. Include rollback and missing-content runs.
- [ ] Apply the framework cost and acceptance gates on WebGPU and WebGL 2, a physical laptop and a phone. Report actual devices, compressed sizes, frame tails, first-use stalls and ten-cycle teardown. Hold missing measurements.
- [ ] Audit rights through shipped files, verify offline-only models stay out of the build and record fallback ownership. Mark absent GEN_45–47 features unapproved. Require a fresh scoped review for later additions and QA_30 approval for GNM faces.

## Evidence and handoff

2026-12-21: a first pass by Iris recommends a hold. Its evidence is at 3c193fa on `codex/qa_31-iris`. It waits for GEN_50, then a physical laptop and phone.

2026-12-22: GEN_50 is in and a physical laptop passes, with evidence at f96bf0c on the same branch. It waits for a phone. Paused while Iris works on CORE_24.

Pending. Record date, revision, inputs, changed paths, commands, results, limits and next consumer in `tasks/evidence/QA_31/README.md`. Run focused checks and the board and scope checks. For runtime changes run npm test. For visible changes include matched views and a human critique.
