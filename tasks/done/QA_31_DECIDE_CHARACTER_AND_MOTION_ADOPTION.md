# QA_31 — Decide character and motion adoption

Milestone: A3
Depends on: GEN_38, GEN_44, GEN_50
Priority: optional
Owner: iris
Writes: tasks/evidence/QA_31
Blocked by: none

## Outcome

Independently review the complete resident demonstration against the current build. Record pass, hold or reject per feature and quality tier. This gate is mandatory for adoption of any candidate.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

## Acceptance

- [x] Replay the shared route with three statures, a fixed crowd and a second data-only action sequence. Compare gait, gestures, contacts, continuity, input and cancellation. Include rollback and missing-content runs.
- [x] Apply the framework cost and acceptance gates on WebGPU and WebGL 2, a physical laptop and a phone. Report actual devices, compressed sizes, frame tails, first-use stalls and ten-cycle teardown. Hold missing measurements. *Phone figures waived by the owner on 2026-12-22.*
- [x] Audit rights through shipped files, verify offline-only models stay out of the build and record fallback ownership. Mark absent GEN_45–47 features unapproved. Require a fresh scoped review for later additions and QA_30 approval for GNM faces.

## Evidence and handoff

2026-12-21: a first pass by Iris recommends a hold. Its evidence is at 3c193fa on `codex/qa_31-iris`. It waits for GEN_50, then a physical laptop and phone.

2026-12-22: GEN_50 is in and a physical laptop passes, with evidence at f96bf0c on the same branch. It waits for a phone. Paused while Iris works on CORE_24.

2026-12-22 • integrated at d1ada10. [Evidence](../evidence/QA_31/README.md). The owner adopted greeting, normal walking and sitting. Bow and turn stay on hold. Steep flights with this walk, foot contact for the whole crowd and Anny bodies are rejected. A physical laptop holds 60 fps on both renderers and tiers, one start each. No phone was measured: the owner tried one, found it working but in need of optimisation, and accepted that for now. CORE_25 holds the mobile work. The review is not independent, because Iris built most of what it covers. GEN_51 is next.
