# QA_28 — Decide pilot adoption

Milestone: A3
Depends on: GEN_12, CORE_21
Priority: required
Owner: unassigned
Writes: tools/generative/pilotReview.mjs, tasks/evidence/QA_28
Blocked by: none

## Outcome

Review the integrated pilot against GEN_02 with the measurement protocol. This is a decision gate before expanding the framework.

[Generative Framework](../GENERATIVE.md) · Missions and scenes · Coordinator review. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [ ] Validate a synthetic city fixture without Arequipa globals, then restore the pilot. Demonstrate incompatible content fails before side effects and campaign saves stay untouched.
- [ ] Reproduce the full route, negative fixtures, data-only edit and baseline route in fresh builds. Verify both camera handoffs, checkpoint continuity, visual comparison and resource teardown. Include device coverage gaps.
- [ ] Record pass or hold for each threshold and rerun every failed check after correction. Keep the card open on hold. Archive a disable and rollback rehearsal and name the next migration candidate.
- [ ] Run the combined build, tests and review matrix. Attach reference views, cost ledger, reproducible failure cases, reruns and remaining limits.

## Evidence and handoff

Pending. Save commands, inputs, revision, results and remaining risks in `tasks/evidence/QA_28/README.md`. Next consumer — SZ_01 and CORE_05.
