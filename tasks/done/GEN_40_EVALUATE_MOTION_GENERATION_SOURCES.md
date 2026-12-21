# GEN_40 — Evaluate motion generation sources

Milestone: A3
Depends on: GEN_01, QA_28
Priority: optional
Owner: iris
Writes: tools/generative/motionResearch, tasks/evidence/GEN_40
Blocked by: none

## Outcome

Produce a source and rights matrix for GEN_41. Include HY-Motion, MoMask, a reusable alternative and an original hand-keyed control. A documented hold is a valid research result.

Follow the [character and motion plan](../GENERATIVE.md#character-bodies-and-motion). Confirm shared interfaces and reserve integration paths before changing existing consumers.

## Acceptance

- [x] Check code, weights, datasets, performers, output, territory, redistribution and commercial use separately. Record primary links, revisions, review date, uncertainty and notices. Do not download or run unapproved inputs.
- [x] Compare permitted sources on the same wave, turn and sit brief. Record seeds, hardware, wall time, format, foot drift, cleanup time and human critique. Separate published claims from local measurements.
- [x] Deliver one redistributable fixture or the hand-keyed control with provenance. Reject unresolved sources from publication. Keep prompts, model weights and inference outside game packs.

## Evidence and handoff

2026-12-21 • f674ec3, integrated at b874b97. [Evidence](../evidence/GEN_40/README.md). GEN_41 should start from the original hand-keyed wave, turn and sit. CMU recordings are permitted inside the game after foot cleanup. HY-Motion and MoMask are rejected. The owner judged the poses in the still sheet natural enough and approved the merge. Timing has not been reviewed in motion. Codex reviewed the card after the merge and found that the AMC reader accepted malformed root rotations. 82f8b78, integrated at b56861e, refuses those and related damage. npm test was not run because no game file changed. The owner also asked for a Kimodo trial, which needs the owner to accept its licences first.
