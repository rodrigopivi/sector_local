# ART_13 — Detail resident appearance

Milestone: A3
Depends on: ART_10
Priority: required
Owner: iris
Writes: src/pedestrians.ts, src/residentLooks.ts, tests/pedestrians.test.mjs, tasks/evidence/ART_13
Blocked by: none

## Outcome

Replace the ART_10 mannequins with believable stylized residents. Add sculpted heads with painted faces, hair with volume and a hairline, continuous tapered limbs, hands, shaped torsos, clothing detail, a shared fabric texture and a few accessories. Keep every movement, avoidance, evacuation and guided-tour behaviour from ART_10 unchanged. Full photorealistic or licensed human models remain a separate decision.

## Acceptance

- [x] Compare close and play-distance views before and after on both renderers. Check variety, face readability and joint continuity in motion and seated.
- [x] Record draw calls, triangles, bytes and frame cost on Low, High and touch. Confirm tour stillness and all existing tests.

## Evidence and handoff

16 December 2026 • 46ee506 (code 065596d), integrated at d880e23. [Matched camera review and costs](../evidence/ART_13/README.md). The bench and walker comparisons show continuous joints, shaped heads and readable accessories. Shared face shapes and stiff side locks remain visible up close. Headless evidence shows 20 resident draws (+7), up to 244,093 triangles with hidden styles counted, and steady pacing on both renderers and emulated touch. No distance simplification. Scope and board clean, pedestrian tests 15/15. Production build and all 271 tests passed on integrated main with two concurrent test files. Physical device performance remains unverified.
