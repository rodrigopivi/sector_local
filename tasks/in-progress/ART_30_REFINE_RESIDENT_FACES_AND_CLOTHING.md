# ART_30 — Refine resident faces and clothing

Milestone: A3
Depends on: ART_16, ART_17, QA_28
Priority: optional
Owner: iris-2
Writes: src/residentLooks.ts, src/residents/wardrobe.ts, assets/runtime/wardrobe, src/pedestrians.ts, tests/art_30.test.mjs, tasks/evidence/ART_30
Blocked by: none

## Outcome

Improve close-range facial variation and fabric detail using existing resident rig and atlas contracts. Keep changes repeatable by resident ID.

[City Immersion](../CITY_IMMERSION.md) · Visual Fidelity · Suggested for Iris. Use ART_14, ART_16 and ART_17 as the starting point.

## Acceptance

- [ ] Compare adults, children and seniors in existing fixed views. Show distinct garments, readable expressions and atlas edges at walking distance.
- [ ] Test sitting, turning and walking, inspect clipping and preserve family identity across reload. Record asset rights and decoded texture size.
- [ ] Run focused checks and npm test. Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

Pending. Save the tested revision, checks, measurements, limitations and next integration step in `tasks/evidence/ART_30/README.md`.
