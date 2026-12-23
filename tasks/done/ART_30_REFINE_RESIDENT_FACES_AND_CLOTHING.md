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

- [x] Compare adults, children and seniors in existing fixed views. Show distinct garments, readable expressions and atlas edges at walking distance.
- [x] Test sitting, turning and walking, inspect clipping and preserve family identity across reload. Record asset rights and decoded texture size.
- [x] Run focused checks and npm test. Apply the City Immersion evidence and performance protocol, including comparison with the previous build.

## Evidence and handoff

22 December 2026, commit ed85a22. [Report](../evidence/ART_30/README.md). Woven cloth, white shirts under suits, repaired seams and ankles, and fewer lookalikes for all 130 residents and the ten on Jerusalén. The game shows it by default. npm test: 1,001 passed, 7 skipped, 1 failed. The failure was a steering wait in `riding.integration.test.mjs` on a busy machine. The file then passed 3 of 3 alone, twice.

The WebGL 2 buffer warning in the report did not appear in 22 starts, 10 of them slowed, once CORE_30 was merged in.

Accepted with limits. Frame times and a physical phone are pending. Faces improve little, because the portraits are the same photographs.
