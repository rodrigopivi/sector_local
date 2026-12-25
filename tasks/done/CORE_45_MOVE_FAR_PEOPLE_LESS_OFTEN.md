# CORE_45 — Move far people less often

Milestone: A3
Depends on: ENG_06
Priority: optional
Owner: smith
Writes: src/pedestrians.ts, tests/core_45.test.mjs, tasks/evidence/CORE_45
Blocked by: none

## Outcome

[ENG_01](../evidence/ENG_01/README.md): 271 people move in every frame, but only 29 of them are near enough to be drawn. After the grid of ENG_06 the rest of their work is the largest cost of a frame. People nobody can see move in larger, rarer steps.

## Acceptance

- [x] Nobody jumps, slides or stands inside something when the player comes near, also on the bicycle.
- [x] Meetings, waiting at kerbs and mission people stay as they are.
- [x] Work per frame before and after with the tools of ENG_01. The budget for people is 2.5 ms.
- [x] Run npm test.

## Evidence and handoff

25 December 2026, tested at `2771682`. [Evidence](../evidence/CORE_45/README.md). Adopted in another way than planned: everybody still moves in every frame, but looks only at people within 5 m. The people's part of a frame falls from about 3 to 1.0–1.2 ms, and 416 million compared values are exactly equal. Rarer steps for far people would save another 0.4–0.6 ms and change places and meetings, so they were left out. The lap with phone settings shows no gain. npm test: 1393 pass, 7 skipped, none fails. Phones were not measured.
