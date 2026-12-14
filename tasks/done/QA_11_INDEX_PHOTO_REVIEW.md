# QA_11 — Index the plaza photo review

Milestone: A2P
Depends on: QA_08, FX_04
Priority: required
Owner: codex
Writes: tasks/evidence/QA_11, tools/check-photo-index.mjs
Blocked by: none

## Outcome

Prepare the comparison checklist for QA_03 using existing references, the QA_08 gallery and subsequent A2P evidence. Read existing images and reports in place. Do not edit baselines, approve the scene or implement visual corrections.

## Acceptance

- [x] Map every QA_08 pair to the original photo, baseline, latest comparable render and a named camera and mood. Explicitly mark missing or unmatched angles and preserve original credit links.
- [x] Include the night and rain comparisons. For each landmark record a concrete feature to inspect, remaining uncertainty and a space for the optimized capture and QA_03 verdict.
- [x] Verify local links and coverage with a repeatable check. Provide a prioritized shortlist of visible discrepancies, with evidence and the appropriate module for each. Send proposed tasks to the coordinator.

## Evidence and handoff

14 December 2026 · [Comparison gallery](../evidence/QA_11/index.html) · [Ranked proposals and missing angles](../evidence/QA_11/README.md)

The lead reviewed all 12 QA_08 photo pairs and six additional dry and rainy views. The approved scope check passed for the review branch. On integrated main, node tools/check-photo-index.mjs verified the original references, baseline images, credit mappings, local links and navigation at 390 and 1280 px. No baseline or runtime changes. QA_03 still needs the ART_03 captures, motion and physical device review, the missing angles and an explicit visual verdict.
