# GEN_33 — Isolate keeper lighting

Milestone: A3
Depends on: GEN_12
Priority: required
Owner: unassigned
Writes: src/generative/pilot.ts, src/generative/keeperLight.ts, tests/gen_33.test.mjs, tasks/evidence/GEN_33
Blocked by: Independent QA_28 Phase 2 on 197266f

## Outcome

Resolve the QA_28 interaction stalls without changing shared scene lighting. Supersede the GEN_12 fill technique while preserving night readability.

## Acceptance

- [ ] Keep scene light count stable through mount, conversation, release and disposal. Preserve borrowed materials and the default route.
- [ ] Check day and night framing, face detail, both outfits, cleanup and both renderers.
- [ ] Compare first pedal and cold greeting gaps against controls, recheck jumps and record costs and limitations for independent QA_28 review.

## Evidence and handoff

Paused for Iris. Worker stopped with runtime 197266f and evidence a18a321 on codex/gen_33-codex. Scope checked against f380958. Reclaim for acceptance after SZ_15. Preserve the candidate and compare independent results before integration.
