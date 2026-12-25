# CORE_45 — Move far people less often

Milestone: A3
Depends on: ENG_06
Priority: optional
Owner: unassigned
Writes: src/pedestrians.ts, tests/core_45.test.mjs, tasks/evidence/CORE_45
Blocked by: none

## Outcome

[ENG_01](../evidence/ENG_01/README.md): 271 people move in every frame, but only 29 of them are near enough to be drawn. After the grid of ENG_06 the rest of their work is the largest cost of a frame. People nobody can see move in larger, rarer steps.

## Acceptance

- [ ] Nobody jumps, slides or stands inside something when the player comes near, also on the bicycle.
- [ ] Meetings, waiting at kerbs and mission people stay as they are.
- [ ] Work per frame before and after with the tools of ENG_01. The budget for people is 2.5 ms.
- [ ] Run npm test.

## Evidence and handoff

Pending.
