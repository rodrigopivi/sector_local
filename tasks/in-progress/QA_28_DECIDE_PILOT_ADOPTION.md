# QA_28 — Decide pilot adoption

Milestone: A3
Depends on: GEN_12, CORE_21
Priority: required
Owner: iris
Writes: tools/generative/pilotReview.mjs, tasks/evidence/QA_28
Blocked by: none

## Outcome

Review the integrated pilot against GEN_02 with the measurement protocol. This is a decision gate before expanding the framework.

[Generative Framework](../GENERATIVE.md) · Missions and scenes · Coordinator review. Follow the shared contracts, ownership and measurement rules there.

## Acceptance

- [x] Validate a synthetic city fixture without Arequipa globals, then restore the pilot. Demonstrate incompatible content fails before side effects and campaign saves stay untouched.
- [x] Reproduce the full route, negative fixtures, data-only edit and baseline route in fresh builds. Verify both camera handoffs, checkpoint continuity, visual comparison and resource teardown. Include device coverage gaps.
- [ ] Record pass or hold for each threshold and rerun every failed check after correction. Keep the card open on hold. Archive a disable and rollback rehearsal and name the next migration candidate.
- [x] Run the combined build, tests and review matrix. Attach reference views, cost ledger, reproducible failure cases, reruns and remaining limits.

## Evidence and handoff

**HOLD · 2026-12-21.** Iris's [review and reproduction steps](../evidence/QA_28/README.md) at 6e27f2f include the tool and variant from 9573179. The coordinator reproduced the offline checks and variant build. Synthetic city validation passed. Running a second city remains SZ_01 work. Physical device coverage is outstanding. Three suite failures passed isolated reruns.

All six first-pedal gaps exceeded the 16.8 ms control. Three exceeded 100 ms. The first WebGL 2 greeting after a light change exceeded 100 ms in six of six samples. Keep SZ_01 and CORE_05 gated. After correcting the lighting, rerun rides with controls three times per backend, WebGL 2 cold launches in both orders, rapid jumps and visual and teardown checks. Retain the original evidence and record the tested fix revision before reconsidering adoption.
